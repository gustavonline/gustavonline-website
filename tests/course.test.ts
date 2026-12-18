import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { CourseEnrollment } from "../worker/index";
import type { Env } from "../worker/types";

const email = "owner@example.com";
const endpoint = "https://gustavonline-api.gustavonline.workers.dev";
const origin = "https://starters.onlinesourdough.com";
const names = [
  ["an extra pair of hands", "a pen, some paper and five minutes"],
  ["where should we look", "what does a good result look like"],
  ["just talk it through", "start with the result you want"],
];

function fixture() {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  let alarm = 0;
  let state: unknown;
  const storage = {
    get: async () => structuredClone(state),
    put: async (_key: string, value: unknown) => { state = structuredClone(value); },
    sync: async () => {},
    transaction: async (cb: (tx: unknown) => Promise<void>) => cb(storage),
    setAlarm: async (time: number) => { alarm = time; },
  };
  const ctx = { storage, blockConcurrencyWhile: (fn: () => unknown) => fn() } as unknown as DurableObjectState;
  const env = {
    ALLOWED_ORIGINS: origin, KIT_API_KEY: "unused", COURSE_MODE: "pilot", COURSE_TEST_EMAIL: email,
    COURSE_DRAFT_IDS: "11,12,13", COURSE_ENROLLMENTS: {
      idFromName: (name: string) => name,
      get: () => ({ fetch: (url: string, init: RequestInit) => course.fetch(new Request(url, init)) }),
    },
  } as unknown as Env;
  const course = new CourseEnrollment(ctx, env);
  const contact = { email_address: email, id: 45, state: "active", fields: { source: "resources-course" } };
  const options = { status: "completed", recipients: 1, extra: false, error: false, draft: true, existing: false, omitStatus: false, broad: false };
  const sent: { send_at: string; subject: string; subscriber_filter: unknown }[] = [];
  const tags: string[] = [];
  const requests = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    const data = init?.body && JSON.parse(String(init.body));
    const ok = Response.json.bind(Response);
    if (url === origin + "/api/course") return data?.token === "a".repeat(64) ? ok({ email }) : new Response(null, { status: 403 });
    const path = url.replace("https://api.kit.com/v4/", "");
    const pagination = { has_next_page: false };
    if (path === "subscribers?status=all&email_address=owner%40example.com")
      return ok({ subscribers: options.existing ? [contact] : [], pagination });
    if (path === "subscribers" || path === "subscribers/45" || path === "tags/7/subscribers/45") {
      if (init?.method === "PUT") contact.fields = data.fields;
      return ok({ subscriber: contact });
    }
    if (path === "tags") {
      tags.push(data.name);
      return ok({ tag: { name: data.name, id: 7 } });
    }
    if (path === "tags/7/subscribers?status=all") return ok({ subscribers: options.extra ? [contact, contact] : [contact], pagination });
    if (/^broadcasts\/1[123]$/.test(path)) {
      const id = Number(path.split("/")[1]);
      return ok({ broadcast: { id, status: options.omitStatus ? undefined : options.draft ? "draft" : "scheduled", public: false, send_at: null,
        subject: names[id - 11][0], preview_text: names[id - 11][1], content: "<p>Lesson</p>", email_template: { id: 5 } } });
    }
    if (path.startsWith("broadcasts/1") && path.endsWith("/stats") && path.length === "broadcasts/11/stats".length) return ok({ broadcast: { id: Number(path.split("/")[1]), stats: { status: options.draft ? "draft" : "completed" } } });
    if (path === "broadcasts") {
      sent.push(data);
      if (options.error) throw new Error("Ambiguous response");
      const filter = { ...data.subscriber_filter[0], any: options.broad ? [{ type: "tag", ids: [8] }] : [], none: [] };
      return ok({ broadcast: { ...data, subscriber_filter: [filter], id: sent.length, status: options.omitStatus ? undefined : "scheduled" } });
    }
    if (/^broadcasts\/[123]\/stats$/.test(path)) return ok({ broadcast: { id: Number(path.split("/")[1]), stats: options } });
    throw new Error("Unexpected request");
  });
  const start = (proof = "a".repeat(64)) => worker.fetch(new Request(endpoint + "/course/confirm", {
    method: "POST", headers: { Origin: endpoint }, body: new URLSearchParams({ token: proof }),
  }), env);
  async function tick() {
    vi.setSystemTime(alarm);
    await course.alarm();
  }
  return { env, course, requests, start, options, contact, sent, tags, tick, state: () => state };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("confirmed three-day course", () => {
  it("allows Resources CORS on the newsletter, keeps link previews inert and blocks an unverified POST", async () => {
    const f = fixture();
    const cors = await worker.fetch(new Request(endpoint + "/newsletter", { method: "OPTIONS", headers: { origin } }), f.env);
    expect(cors.headers.get("Access-Control-Allow-Origin")).toBe(origin);
    const confirmation = await worker.fetch(new Request(endpoint + "/course/confirm"), f.env);
    expect(confirmation.status).toBe(200);
    // A no-referrer policy sends Origin: null on the confirmation POST in Chromium.
    expect(confirmation.headers.get("Referrer-Policy")).toBe("same-origin");
    expect(f.requests).not.toHaveBeenCalled();
    expect((await f.start("b".repeat(64))).status).toBe(403);
    expect(f.state()).toBeUndefined();
    f.env.COURSE_TEST_EMAIL = "somebody@example.com";
    expect((await f.start()).status).toBe(503);
    f.env.COURSE_MODE = undefined;
    expect((await f.start()).status).toBe(503);
    expect(f.state()).toBeUndefined();
  });

  it("schedules each lesson once, 24 hours apart, and only then adds a new subscriber to Monday", async () => {
    const f = fixture();
    f.env.COURSE_MODE = "live";
    expect((await f.start()).ok).toBe(true);
    for (let i = 0; i < 3; i++) {
      await f.tick();
      await f.start();
      await f.course.alarm();
      expect(f.sent).toHaveLength(i + 1);
      expect(f.sent[i]).toMatchObject({ subject: names[i][0], public: false,
        subscriber_filter: [{ all: [{ type: "tag", ids: [7] }] }] });
      expect(f.contact.fields.source).toBe("resources-course");
      await f.tick();
    }
    expect(f.sent.map(m => Date.parse(m.send_at) - Date.parse(f.sent[0].send_at))).toEqual([0, 86400000, 172800000]);
    expect(f.contact.fields.source).toBe("onlinesourdough");
    expect(f.state()).toBe("complete");
    for (const [, init] of f.requests.mock.calls) expect(init?.redirect).toBe("manual");
    await f.start();
    await f.course.alarm();
    expect(f.sent).toHaveLength(3);
  });

  it("keeps a pilot off Monday even if production opens before day three", async () => {
    const f = fixture();
    await f.start();
    f.env.COURSE_MODE = "live";
    for (let i = 0; i < 6; i++) await f.tick();
    expect(f.state()).toBe("complete");
    expect(f.contact.fields.source).toBe("resources-course");
  });

  it("retains another newsletter source and marks completion separately", async () => {
    const f = fixture();
    f.env.COURSE_MODE = "live";
    f.options.existing = true;
    f.contact.fields.source = "arcitai";
    await f.start();
    for (let i = 0; i < 6; i++) await f.tick();
    expect(f.contact.fields.source).toBe("arcitai");
    expect(f.tags.at(-1)).toBe("OSM course complete");
  });

  it("never retries a send after an ambiguous acknowledgement", async () => {
    const f = fixture();
    await f.start();
    f.options.error = true;
    await f.tick();
    await f.course.alarm();
    expect(f.sent).toHaveLength(1);
    expect(f.state()).toMatchObject({ phase: "claimed" });
  });

  it("checks active status before every lesson and never resubscribes a cancellation", async () => {
    const f = fixture();
    await f.start();
    await f.tick();
    await f.tick();
    f.contact.state = "cancelled";
    await f.tick();
    expect(f.state()).toBe("stopped");
    expect(f.sent).toHaveLength(1);
  });

  it("refuses an unsafe audience, non-draft template and disabled mode", async () => {
    const f = fixture();
    await f.start();
    f.options.extra = true;
    await f.tick();
    f.options.extra = false;
    f.options.draft = false;
    await f.tick();
    f.options.draft = true;
    f.env.COURSE_MODE = "off";
    await f.tick();
    expect(f.sent).toHaveLength(0);
  });

  it("checks draft stats if status is missing and accepts only empty extra filter groups", async () => {
    const f = fixture();
    f.options.omitStatus = true;
    f.options.draft = false;
    await f.start();
    await f.tick();
    expect(f.sent).toHaveLength(0);
    f.options.draft = true;
    await f.tick();
    expect(f.state()).toMatchObject({ phase: "waiting", day: 0 });
    await f.tick();
    f.options.broad = true;
    await f.tick();
    expect(f.state()).toMatchObject({ phase: "claimed", day: 1 });
  });

  it("waits for one completed recipient before progressing", async () => {
    const f = fixture();
    await f.start();
    await f.tick();
    f.options.status = "sending";
    await f.tick();
    f.options.status = "completed";
    f.options.recipients = 0;
    await f.tick();
    expect(f.sent).toHaveLength(1);
    expect(f.state()).toMatchObject({ phase: "waiting", day: 0 });
  });
});
