import { CourseKit, validId } from "./course-kit";
import type { Env } from "./types";
import { isValidEmail } from "../shared/contracts/content";

const minute = 60000;
const day = 1440 * minute;
const source = "https://starters.onlinesourdough.com";
const endpoint = "https://gustavonline-api.gustavonline.workers.dev";
type Job = {
  email: string; pilot: boolean; key: string; day: number; due: number; person?: number; tag?: number;
  phase: "ready" | "claimed" | "waiting" | "finish"; broadcast?: number; sentAt?: number; failures: number;
};

function settings(env: Env, email?: string) {
  const ids = env.COURSE_DRAFT_IDS?.split(",").map(Number);
  if (!env.KIT_API_KEY || ids?.length !== 3 || new Set(ids).size !== 3 || !ids.every(validId)) return;
  if (env.COURSE_MODE === "live" || (env.COURSE_MODE === "pilot" && env.COURSE_TEST_EMAIL
      && (!email || env.COURSE_TEST_EMAIL.trim().toLowerCase() === email))) return ids;
}

function page(message: string, status = 200, confirm = false) {
  const nonce = crypto.randomUUID();
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Onlinesourdough · 3-day course</title><style nonce="${nonce}">body{font:18px/1.5 system-ui;color:#30251d;background:#fbfaf7;max-width:31rem;margin:10vh auto;padding:1.5rem}button{background:#30251d;color:white;font:inherit;padding:.6em 1em;border:0;border-radius:.3em}a{color:inherit}</style>
<main><h1>3-day course</h1><p>${message}</p>
${confirm ? `<form method="post"><input type="hidden" name="token"><button disabled>Start my course</button></form>
<script nonce="${nonce}">const t=location.hash.slice(1);if(/^[a-f0-9]{64}$/.test(t)){document.querySelector('input').value=t;document.querySelector('button').disabled=false}</script>` : ""}
<p><a href="${source}/free-course">Back to Starters</a></p></main></html>`, { status, headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "same-origin",
    "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
  } });
}

export async function courseConfirmation(request: Request, env: Env) {
  const unavailable = () => page("We could not start the course. Please request a fresh link from Starters.", 503);
  const namespace = env.COURSE_ENROLLMENTS;
  if (!namespace || !settings(env)) return unavailable();
  // Link previews and inbox scanners must never enrol a reader.
  if (request.method === "GET") return page("Start the three free emails and get the Monday letter afterwards. You can unsubscribe anytime.", 200, true);
  if (request.method !== "POST" || request.headers.get("Origin") !== endpoint) return page("Open the link in your email.", 403);
  try {
    const token = (await request.formData()).get("token");
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return page("Invalid confirmation link.", 400);
    const response = await fetch(source + "/api/course", {
      method: "POST", redirect: "manual", headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }), signal: AbortSignal.timeout(10000),
    });
    if (response.status === 403) return page("This link has expired or has already been used. Check your inbox for Day 1 or request a fresh link.", 403);
    if (!response.ok) return unavailable();
    const { email } = await response.json() as { email: string };
    if (typeof email !== "string" || email !== email.trim().toLowerCase() || !isValidEmail(email) || !settings(env, email)) return unavailable();
    const stub = namespace.get(namespace.idFromName("v10:" + email));
    const enrolled = await stub.fetch("https://course.internal/start", { method: "POST", body: email });
    if (!enrolled.ok) return unavailable();
    return page("Thank you for confirming. Check your inbox for Day 1.");
  } catch { return unavailable(); }
}

export class CourseEnrollment {
  constructor(private ctx: DurableObjectState, private env: Env) {}

  async fetch(request: Request) {
    const email = await request.text();
    if (!settings(this.env, email) || !isValidEmail(email)) return new Response(null, { status: 403 });
    return this.ctx.blockConcurrencyWhile(async () => {
      const storage = this.ctx.storage;
      if (!await storage.get("course")) {
        const job: Job = { email, pilot: this.env.COURSE_MODE === "pilot", key: crypto.randomUUID(), phase: "ready", day: 0, due: Date.now(), failures: 0 };
        await this.save(job, job.due);
      }
      return new Response(null, { status: 204 });
    });
  }

  private async save(job: Job, time: number) {
    await this.ctx.storage.transaction(async tx => {
      await tx.put("course", job);
      await tx.setAlarm(time);
    });
  }

  async alarm() {
    const storage = this.ctx.storage;
    const job = await storage.get<Job | string>("course");
    if (!job || typeof job === "string") return;
    if (job.phase === "claimed") {
      console.error("course_reconcile", { key: job.key, day: job.day + 1 });
      return;
    }
    const ids = settings(this.env, job.email);
    if (!ids || (!job.pilot && this.env.COURSE_MODE !== "live")) return this.save(job, Date.now() + 60 * minute);
    if (job.due > Date.now()) return this.save(job, job.due);
    const kit = new CourseKit(this.env);
    try {
      const person = await kit.contact(job.email, job.person);
      if (person.state !== "active") {
        await storage.put("course", "stopped");
        return;
      }
      job.person = person.id;
      if (job.phase === "waiting") {
        if (!await kit.sent(job.broadcast!)) {
          if (Date.now() - job.sentAt! > day) throw new Error("Stalled broadcast");
          return this.save(job, Date.now() + 5 * minute);
        }
        if (job.day < 2) {
          job.day++;
          job.phase = "ready";
          job.failures = 0;
          job.due = Math.max(Date.now(), job.sentAt! + day - minute);
          return this.save(job, job.due);
        }
        job.phase = "finish";
      }
      if (job.phase === "finish") {
        if (!job.pilot) await kit.finish(person);
        await storage.put("course", "complete");
        return;
      }

      job.tag ??= await kit.tag(person, "osm-v9-" + job.key);
      const schedule = await kit.prepare(job.day, ids[job.day], job.tag, person);
      // Persist a claim before the only non-idempotent request. An ambiguous response needs human reconciliation.
      job.phase = "claimed";
      job.sentAt = Date.now() + minute;
      await storage.put("course", job);
      await storage.sync();
      job.broadcast = await schedule("osm-v9-" + job.key + "-" + (job.day + 1), job.sentAt);
      job.phase = "waiting";
      job.failures = 0;
      job.due = job.sentAt + 2 * minute;
      await this.save(job, job.due);
    } catch {
      console.error("course_check", { key: job.key, day: job.day + 1, phase: job.phase });
      if (job.phase !== "claimed" && ++job.failures <= 6) await this.save(job, Date.now() + job.failures * 5 * minute);
    }
  }
}
