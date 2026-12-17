import { queryContent, toPublicPost, type NotionContent } from "./adapters/notion";
import { corsHeaders, json } from "./http";
import type { Env } from "./types";

const channels = [
  { id: "linkedin", name: "LinkedIn", hosts: ["linkedin.com", "lnkd.in"] },
  { id: "x", name: "X", hosts: ["x.com", "twitter.com"] },
  { id: "youtube", name: "YouTube", hosts: ["youtube.com", "youtu.be"] },
] as const;
const statuses = ["Published", "Publiceret"];
const types = ["Content", "Edition"];
type Post = { id: typeof channels[number]["id"]; title: string; date: string; link: string };

function publishedPost(page: NotionContent): Post | null {
  const p = page.properties;
  if (page.archived || page.in_trash || !statuses.includes(p?.Status?.select?.name ?? "")
    || !types.includes(p?.Type?.select?.name ?? "")) return null;

  const post = toPublicPost(page);
  if (!post || !(Date.parse(post.date) <= Date.now())) return null;
  // A cross-post can list several channels but only has one public URL.
  const url = new URL(post.url);
  if (url.username || url.password || url.port || url.pathname === "/") return null;
  const host = url.hostname.replace(/^www\./, "");
  const channel = channels.find(({ name, hosts }) =>
    hosts.some((h) => h === host) && p?.Channels?.multi_select?.some((c) => c.name === name));
  return channel ? { id: channel.id, title: post.title.trim(), date: post.date, link: post.url } : null;
}

async function youtubeFallback(channel: string): Promise<Post | null> {
  if (!/^UC[\w-]{22}$/.test(channel)) return null;
  const response = await fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + channel,
    { signal: AbortSignal.timeout(4000) });
  if (!response.ok) return null;
  const feed = await response.text();
  for (const [, entry] of feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const date = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    const title = entry.match(/<title>([^<]+)<\/title>/)?.[1].trim()
      .replaceAll("&quot;", '"').replaceAll("&apos;", "'").replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">").replaceAll("&amp;", "&");
    if (id && title && date && Date.parse(date) <= Date.now()) {
      return { id: "youtube", title, date, link: "https://www.youtube.com/watch?v=" + id };
    }
  }
  return null;
}

async function loadMedia(env: Env) {
  const pages = await queryContent(env, { and: [
    { or: statuses.map((equals) => ({ property: "Status", select: { equals } })) },
    { or: types.map((equals) => ({ property: "Type", select: { equals } })) },
    { or: channels.map(({ name }) => ({ property: "Channels", multi_select: { contains: name } })) },
    { property: "Public URL", url: { is_not_empty: true } },
  ] });
  // queryContent sorts by publish date descending.
  const latest = new Map<Post["id"], Post>();
  for (const page of pages) {
    const post = publishedPost(page);
    if (post && !latest.has(post.id)) latest.set(post.id, post);
    if (latest.size === channels.length) break;
  }
  if (!latest.has("youtube") && env.YOUTUBE_CHANNEL_ID) {
    const video = await youtubeFallback(env.YOUTUBE_CHANNEL_ID).catch(() => null);
    if (video) latest.set("youtube", video);
  }
  return { posts: channels.flatMap(({ id }) => latest.get(id) ?? []) };
}

export async function handleMedia(request: Request, env: Env) {
  // Cache only the public data. Apply the origin allowlist separately on every hit.
  const key = new Request(new URL("/media", request.url));
  const cache = (globalThis.caches as CacheStorage & { default?: Cache })?.default;
  let response = await cache?.match(key).catch(() => undefined);
  if (!response) {
    try {
      response = Response.json(await loadMedia(env), { headers: { "Cache-Control": "public, max-age=900" } });
    } catch {
      return json({ error: "Media is temporarily unavailable." }, 502, request, env);
    }
    await cache?.put(key, response.clone()).catch(() => undefined);
  }
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(corsHeaders(request, env))) headers.set(name, value);
  return new Response(response.body, { headers });
}
