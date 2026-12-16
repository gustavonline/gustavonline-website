// The public Notion feed exposes title, summary, URL and publication date.
// Never read the private page or use its draft attachments to decorate a cover.
const origin = "https://gustavonline-api.gustavonline.workers.dev";
const feed = origin + "/posts?format=newsletter";
const weekly =
  /^(?:newsletter|monday letters?|weekly (?:brief|letter)|week|uge)\b[\s·:#–—-]*(?:(?:week|uge)\s*)?\d*\s*(?:\([^)]*\))?\s*[·:–—-]*\s*/i;
const emoji =
  /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/u;
const iconHints = [
  [/[🎧🎸🎤🎵🎶]/u, "audio", 294],
  [/[📷📸🎥📹]/u, "camera", 205],
  [/[💻🖥📱⌨]/u, "display", 92],
  [/[📕📗📘📚📔📝✍📓]/u, "notebook", 20],
  [/[💬🗣🤖]/u, "council", 170],
  [/[🌱🌿🌻🌷🪴]/u, "plant", 132],
  [/[🍞🥖🥐]/u, "bread", 28],
  [/[🌅🌄🌲🏔🌙☀]/u, "landscape", 214],
];
const subjects = [
  [/\b(?:music|songs?|audio|headphones|podcasts?|listening)\b/i, "audio", 294],
  [/\b(?:gardens?|gardening|seeds?|planting|spring|plants?)\b/i, "plant", 132],
  [/\b(?:sourdough|baking|bread|starter|bakery)\b/i, "bread", 28],
  [/\b(?:my |an? )?AI council\b/i, "council", 27],
  [
    /\b(?:slow thinking|paper notebook|writing by hand|notebooks?|handwriting|journaling)\b/i,
    "notebook",
    18,
  ],
  [
    /\b(?:turning \d+|birthday|camera|film|photos?|video|YouTube)\b/i,
    "camera",
    208,
  ],
  [
    /\b(?:Cinema Display|screens?|monitor|desktop|hardware|laptop|local AI)\b/i,
    "display",
    82,
  ],
  [/\b(?:agents?|chat|meetings?|conversations?|feedback)\b/i, "council", 166],
  [/\b(?:Notion|writing|reading|books?|notes|context)\b/i, "notebook", 261],
  [
    /\b(?:software|code|coding|GitHub|tools?|building|developer)\b/i,
    "display",
    224,
  ],
];
function hash(key) {
  let n = 2166136261;
  for (const char of key) n = Math.imul(n ^ char.codePointAt(0), 16777619);
  return n >>> 0;
}
function topic(text) {
  for (const [pattern, motif, hue] of subjects) {
    const match = text.match(pattern);
    if (match) return { phrase: match[0], motif, hue };
  }
}
// Rank contiguous phrases. Keep short, meaningful groups together, skip filler
// around them, and avoid leaving an article or a preposition at either edge.
function shorten(text, keyword) {
  const filler =
    /^(a|an|the|this|that|my|we|i|how|why|our|your|it|is|was|are|to|of|on|by|in|at|with|for|from|what|when|you|and|or|their|det|den|jeg|en|og|på)$/i;
  let best = "",
    score = -Infinity;
  const clauses = text.split(/[,;:.!?]|\s+(?:and|or|but|og|[·—–|])\s+/i);
  for (const [part, clause] of clauses.entries()) {
    const words = clause.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu) || [];
    for (let i = 0; i < words.length; i++) {
      if (filler.test(words[i])) continue;
      for (let j = i; j < Math.min(i + 3, words.length); j++) {
        const phrase = words.slice(i, j + 1).join(" ");
        if (phrase.length > 16 || filler.test(words[j])) continue;
        const value =
          (keyword && phrase.includes(keyword) ? 6 : 0) +
          (j > i ? 4 : 0) -
          i -
          part * 4;
        if (value > score) {
          score = value;
          best = phrase;
        }
      }
    }
  }
  return best;
}
function design(edition) {
  const seed = hash(edition.slug);
  const title = edition.title.replace(emoji, "").replace(weekly, "").trim();
  const description = [edition.summary, edition.excerpt, edition.sample]
    .filter(Boolean)
    .join(" ");
  const subject = topic(title);
  const style = subject || topic(description);
  const mark = (edition.title + " " + (edition.summary || "")).match(
    emoji,
  )?.[0];
  const phrase = subject?.phrase;
  let label = phrase?.includes(" ") ? phrase : shorten(title, phrase);
  if (!label) label = style?.phrase || shorten(description.replace(emoji, ""));
  if (!label)
    label = new Date(edition.date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const coverTitle = label[0].toUpperCase() + label.slice(1);
  const hint = mark && iconHints.find(([pattern]) => pattern.test(mark));
  const hue = (hint?.[2] ?? style?.hue ?? seed % 360) + (seed % 19) - 9;
  const saturation = 24 + ((seed >>> 8) % 15);
  return {
    coverTitle,
    seed,
    cover: hint?.[1] || style?.motif || "landscape",
    hue,
    saturation,
  };
}

// Extract plain text from the Worker's public article for generically named weeks.
// No markup or external attachments from the response enter the application.
async function publicExcerpt(slug, get) {
  const r = await get("https://gustavonline.com/notes/" + slug + "/", {
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) return "";
  const body =
    (await r.text()).match(/<article>([\s\S]*?)<\/article>/i)?.[1] || "";
  return body
    .replace(/<[^>]*>/g, " ")
    .replace(/&\w+;|&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1600);
}
async function archive(local, get = fetch) {
  const entries = new Map(local.map((e) => [e.slug, { ...e, local: true }]));
  try {
    const response = await get(feed, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw Error("HTTP " + response.status);
    const { posts } = await response.json();
    if (!Array.isArray(posts)) throw Error("Invalid newsletter feed");
    const missing = [];
    for (const post of posts) {
      if (!post) continue;
      const { title, summary, date, url } = post;
      const slug =
        typeof url === "string" &&
        url.match(/^https:\/\/gustavonline\.com\/notes\/([a-z0-9-]+)\/?$/)?.[1];
      if (
        !slug ||
        typeof title !== "string" ||
        !title.trim() ||
        !(Date.parse(date) <= Date.now())
      )
        continue;
      const known = entries.get(slug);
      if (known) {
        if (typeof summary === "string") known.summary = summary;
        continue;
      }
      const entry = {
        slug,
        title,
        date,
        url,
        summary: typeof summary === "string" ? summary : "",
      };
      entries.set(slug, entry);
      if (!title.replace(emoji, "").replace(weekly, "").trim())
        missing.push(entry);
    }
    // Limit parallel reads when importing a long archive.
    for (let i = 0; i < missing.length; i += 4) {
      await Promise.all(
        missing.slice(i, i + 4).map(async (entry) => {
          entry.sample = await publicExcerpt(entry.slug, get).catch(() => "");
        }),
      );
    }
  } catch (error) {
    console.warn("Using the reviewed letters offline.", error.message);
  }
  return [...entries.values()]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .map((entry) => {
      const { slug, title, date, url, local } = entry;
      return {
        slug,
        title: title.replace(emoji, "").trim() || title,
        date,
        url,
        local,
        ...design(entry),
      };
    });
}
export { archive, design };
