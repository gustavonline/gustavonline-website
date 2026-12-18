import { useEffect, useState } from "react";
import fallback from "./media.json";

const endpoint = "https://gustavonline-api.gustavonline.workers.dev/media";
const retiredCopy =
  /\b(?:AI Operating Model|Rent the oven|Grok ?Bot|digital bakery|online bakery|resources\.onlinesourdough\.com)\b/i;

const channels = {
  linkedin: {
    action: "Read on LinkedIn",
    hosts: ["linkedin.com", "lnkd.in"],
  },
  x: { action: "Read on X", hosts: ["x.com", "twitter.com"] },
  youtube: {
    action: "Watch on YouTube",
    hosts: ["youtube.com", "youtu.be"],
  },
};

export function latestMedia(posts, now = Date.now()) {
  if (!Array.isArray(posts)) return fallback;
  return fallback.map((card) => {
    const { action, hosts } = channels[card.id];
    let latest = card;
    for (const post of posts) {
      if (
        post?.id !== card.id ||
        typeof post.title !== "string" ||
        !post.title.trim() ||
        typeof post.date !== "string" ||
        retiredCopy.test(post.title)
      )
        continue;
      const date = Date.parse(post.date);
      if (
        !Number.isFinite(date) ||
        date > now ||
        (latest.date && date <= Date.parse(latest.date))
      )
        continue;
      if (!URL.canParse(post.link)) continue;
      const url = new URL(post.link);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.port ||
        !hosts.includes(url.hostname.replace(/^www\./, ""))
      )
        continue;
      const danish = card.id === "linkedin" && post.language === "da";
      latest = {
        id: card.id,
        label: card.label,
        action: danish ? "Read in Danish" : action,
        language: danish ? "da" : undefined,
        title: post.title,
        date: post.date,
        link: url.href,
      };
    }
    return latest;
  });
}

export function useMedia() {
  const [items, setItems] = useState(fallback);
  useEffect(() => {
    if (
      ![
        "gustavonline.com",
        "www.gustavonline.com",
        "gustavonline.github.io",
      ].includes(location.hostname) ||
      !navigator.onLine
    )
      return;
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => setItems(latestMedia(data?.posts)))
      .catch(() => {
        /* Keep the fallback cards when offline or unmounted. */
      });
    return () => controller.abort();
  }, []);
  return items;
}
