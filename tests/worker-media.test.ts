import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../worker/index";
import type { Env } from "../worker/types";

const origin = "https://onlinesourdough.com";
const env: Env = {
  ALLOWED_ORIGINS: origin, NOTION_TOKEN: "unused", KIT_API_KEY: "unused",
  NOTION_PAPERS_DATA_SOURCE_ID: "content", PUBLIC_SITE_URL: "https://gustavonline.com",
};
const get = (site = origin, bindings = env) => worker.fetch(
  new Request("https://api.example.com/media", { headers: { Origin: site } }), bindings);
const row = (channel: string, url: string, date = "2026-01-01", status = "Published", type = "Edition") => ({
  properties: {
    Title: { title: [{ plain_text: "A post" }] }, Summary: { rich_text: [{ plain_text: "Internal notes" }] },
    Status: { select: { name: status } }, Type: { select: { name: type } },
    Channels: { multi_select: channel.split(",").map((name) => ({ name })) },
    "Public URL": { url }, "Publish date": { date: { start: date } },
  },
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("GET /media", () => {
  it("only sends the latest eligible public title, date and link per channel", async () => {
    const link = "https://www.linkedin.com/posts/example";
    const tweet = "https://x.com/gustavonline/status/123";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ results: [
      row("X", tweet, "2999-01-01"), row("X", tweet, "invalid"), row("X", tweet, undefined, "Draft"),
      row("X", tweet, undefined, "Published", "Source"), { ...row("X", tweet), archived: true },
      { ...row("X", tweet), in_trash: true }, row("LinkedIn", tweet), row("X", "https://x.com.example.org/status"),
      row("X", "http://x.com/name/status/0"), row("X,LinkedIn", tweet, "2026-01-02", "Publiceret", "Content"),
      row("X", tweet + "4"), row("LinkedIn", link), row("YouTube", "https://youtu.be/abcdefghijk"),
    ] }));
    const response = await get();
    expect(await response.json()).toEqual({ posts: [
      { id: "linkedin", title: "A post", date: "2026-01-01", link },
      { id: "x", title: "A post", date: "2026-01-02", link: tweet },
      { id: "youtube", title: "A post", date: "2026-01-01", link: "https://youtu.be/abcdefghijk" },
    ] });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("shares the 15 minute data cache without sharing the original CORS headers", async () => {
    let cached: Response | undefined;
    const cache = { match: async () => cached, put: async (_key: Request, value: Response) => { cached = value; } };
    vi.stubGlobal("caches", { default: cache });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ results: [] }));
    expect((await get()).headers.get("Access-Control-Allow-Origin")).toBe(origin);
    expect(cached?.headers.get("Cache-Control")).toBe("public, max-age=900");
    expect((await get("https://other.example")).headers.has("Access-Control-Allow-Origin")).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("uses the optional YouTube feed when no video is published in the collection", async () => {
    const channel = "UC" + "a".repeat(22);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ results: [] }))
      .mockResolvedValueOnce(new Response("<feed><entry><yt:videoId>abcdefghijk</yt:videoId><title>Data &amp; context</title><published>2026-01-01</published></entry></feed>"));
    expect(await (await get(origin, { ...env, YOUTUBE_CHANNEL_ID: channel })).json()).toEqual({ posts: [
      { id: "youtube", date: "2026-01-01", link: "https://www.youtube.com/watch?v=abcdefghijk", title: "Data & context" },
    ] });
    expect(fetch).toHaveBeenLastCalledWith("https://www.youtube.com/feeds/videos.xml?channel_id=" + channel, expect.anything());
  });

  it("retains other channels if the optional feed fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ results: [row("LinkedIn", "https://lnkd.in/p/abc")] }))
      .mockRejectedValueOnce(new Error("offline"));
    const response = await get(origin, { ...env, YOUTUBE_CHANNEL_ID: "UC" + "a".repeat(22) });
    expect(await response.json()).toMatchObject({ posts: [{ id: "linkedin" }] });
  });

  it("returns a generic error without caching an upstream failure", async () => {
    const put = vi.fn();
    vi.stubGlobal("caches", { default: { match: async () => undefined, put } });
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("internal detail"));
    const response = await get();
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("internal detail");
    expect(put).not.toHaveBeenCalled();
  });
});
