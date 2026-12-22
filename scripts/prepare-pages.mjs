import { mkdir, readFile, writeFile } from "node:fs/promises";

const dist = new URL("../dist/", import.meta.url);
const source = await readFile(new URL("index.html", dist), "utf8");
const origin = "https://gustavonline.com";
const socialPreview = `${origin}/assets/social-preview.png?v=20261222`;
const pages = [
  {
    path: "",
    title: "Gustav Anderson | gustavonline",
    description:
      "online sourdough dad. My girlfriend bakes sourdough, I stole her method to help businesses own their data and context. Desk, letters and open source in Denmark.",
    lastmod: "2026-12-22",
    body: `<section><h1>Gustav Anderson</h1><p>online sourdough dad. My girlfriend bakes sourdough, I stole her method to help businesses own their data and context. Personal desk, Monday letters and open-source projects from Denmark.</p><p>I build businesses on data and context at <a href="https://onlinesourdough.com/">onlinesourdough</a> and share free guides and open setups at <a href="https://starters.onlinesourdough.com/">Starters</a>. For 1:1 work, check out <a href="https://onlinesourdough.com/fermentary/">The Fermentary</a>.</p><h2>Open source projects</h2><ul><li><a href="https://github.com/onlinesourdough/OSM-plugin">The Onlinesourdough Method (OSM)</a></li><li><a href="https://github.com/gustavonline/openpaperdesign">OpenPaperDesign</a></li><li><a href="https://github.com/gustavonline/openrecorder">OpenRecorder</a></li><li><a href="https://github.com/arcitai/agentic-system">Agentic System</a></li></ul><h2>Start with onlinesourdough</h2><ul><li><a href="https://onlinesourdough.com/">onlinesourdough</a>: turn your data and context into a sourdough starter you own.</li><li><a href="https://starters.onlinesourdough.com/">Starters</a>: free guides, open setups and The Onlinesourdough Method.</li><li><a href="https://onlinesourdough.com/fermentary/">The Fermentary</a>: 1:1 work on your data and context architecture and Business Operating Model.</li><li><a href="/newsletter/">Newsletter</a>: Monday letters about what I am building.</li></ul><h2>Find me</h2><ul><li><a href="https://www.youtube.com/@gustavonline">YouTube</a></li><li><a href="https://x.com/gustavonline">X</a></li><li><a href="https://www.linkedin.com/in/gustavandersonn/">LinkedIn</a></li><li><a href="https://github.com/gustavonline">GitHub</a></li></ul></section>`,
  },
  {
    path: "newsletter",
    title: "Newsletter | gustavonline",
    description:
      "Notes and ideas from putting data, AI and software to work. By Gustav Anderson.",
    lastmod: "2026-12-16",
    body: `<section><h1>My Monday letters</h1><p>A newsletter by Gustav Anderson. Get ideas and lessons from my projects with data, AI and software. Take what fits the work you are doing.</p><p><a href="/">Back to Gustav Anderson’s work</a></p><p>Explore <a href="https://onlinesourdough.com/">onlinesourdough</a> and <a href="https://starters.onlinesourdough.com/">Starters</a>.</p></section>`,
  },
  {
    path: "newsletter/thank-you",
    title: "Newsletter signup | gustavonline",
    description: "Your newsletter signup with Gustav Anderson.",
    noindex: true,
    body: `<section><h1>My Monday letters</h1><p>Your newsletter signup is ready. Return to <a href="/">gustavonline</a> or visit <a href="/newsletter/">the newsletter page</a>.</p></section>`,
  },
];

const read = async (path) =>
  JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
async function letterBody(slug) {
  if (slug !== "uge-47-brief")
    return read("../content/letters/" + slug + ".json");
  const { body } = await read("../content/newsletters/" + slug + ".json");
  return body.map((block) => {
    if (block.type === "image")
      return {
        type: "image",
        file: new URL(block.image.external.url).pathname.slice(
          "/assets/notes/".length,
        ),
        caption: block.image.caption.map((t) => t.plain_text).join(""),
      };
    const parts = block.paragraph.rich_text;
    return {
      type: "p",
      text: parts.map((t) => t.plain_text).join(""),
      links: parts.filter((t) => t.href).map((t) => [t.plain_text, t.href]),
    };
  });
}

for (const issue of await read("../src/editorial/index.json")) {
  if (
    !/^[a-z0-9-]+$/.test(issue.slug) ||
    !(Date.parse(issue.date) <= Date.now())
  )
    throw Error("Invalid public letter");
  const blocks = await letterBody(issue.slug);
  if (!blocks.length) throw Error("Empty letter");
  const body =
    "<article><h1>" +
    escapeHtml(issue.title) +
    "</h1>" +
    blocks
      .map((block) =>
        block.type === "image"
          ? '<img src="/assets/notes/' +
            escapeAttribute(block.file) +
            '" alt="' +
            escapeAttribute(block.caption || "") +
            '"/>'
          : "<p>" + escapeHtml(block.text) + "</p>",
      )
      .join("") +
    "</article>";
  pages.push({
    path: "notes/" + issue.slug,
    title: issue.title + " · gustavonline",
    description: issue.excerpt,
    lastmod: issue.date,
    body,
    blocks,
  });
}

for (const page of pages) {
  const url = `${origin}/${page.path ? `${page.path}/` : ""}`;
  let html = withPage(source, page, url);
  if (page.blocks)
    html = insertBeforeHeadEnd(
      html,
      "<script>window.letterBody=" +
        JSON.stringify(page.blocks).replaceAll("<", "\\u003c") +
        "</script>",
    );
  if (page.path) {
    const directory = new URL(`${page.path}/`, dist);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL("index.html", directory), html);
  } else {
    await writeFile(new URL("index.html", dist), html);
  }
}

const sitemapEntries = pages
  .filter((page) => !page.noindex)
  .map((page) => {
    const path = page.path ? `${page.path}/` : "";
    const loc = `${origin}/${path}`;
    return `  <url><loc>${loc}</loc><lastmod>${page.lastmod}</lastmod></url>`;
  });
await writeFile(
  new URL("sitemap.xml", dist),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join("\n")}\n</urlset>\n`,
);
await writeFile(new URL("404.html", dist), notFoundHtml());
await writeFile(new URL(".nojekyll", dist), "");
console.log(`Prepared ${pages.length} direct routes for gustavonline.`);

function withPage(html, page, url) {
  let result = replaceRequired(
    html,
    /<title>.*?<\/title>/is,
    `<title>${escapeHtml(page.title)}</title>`,
    "<title>",
  );
  result = replaceRequired(
    result,
    /<main id="seo-prerender"[^>]*>[\s\S]*?<\/main>/i,
    `<main id="seo-prerender" aria-label="Site content">${page.body}</main>`,
    "#seo-prerender",
  );

  result = replaceMeta(result, "name", "description", page.description);
  result = replaceMeta(result, "property", "og:title", page.title);
  result = replaceMeta(result, "property", "og:description", page.description);
  result = replaceMeta(result, "property", "og:url", url);
  result = replaceMeta(result, "name", "twitter:title", page.title);
  result = replaceMeta(result, "name", "twitter:description", page.description);
  result = replaceMeta(result, "property", "og:image", socialPreview);
  result = replaceMeta(result, "name", "twitter:image", socialPreview);
  result = replaceOrInsert(
    result,
    /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i,
    `<link rel="canonical" href="${escapeAttribute(url)}" />`,
    "canonical link",
  );
  result = removeMeta(result, "name", "robots");
  result = insertBeforeHeadEnd(
    result,
    page.noindex
      ? '<meta name="robots" content="noindex, follow" />'
      : '<meta name="robots" content="index, follow, max-image-preview:large" />',
  );
  result = result.replace(/<script id="seo-jsonld"[\s\S]*?<\/script>/, "");
  return insertBeforeHeadEnd(
    result,
    `<script id="seo-jsonld" type="application/ld+json">${jsonLd(url, page)}</script>`,
  );
}

function replaceMeta(html, attribute, name, content) {
  const escaped = escapeRegExp(name);
  const pattern = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}=["']${escaped}["'])[^>]*>`,
    "gi",
  );
  const tag = `<meta ${attribute}="${name}" content="${escapeAttribute(content)}" />`;
  return replaceOrInsert(html, pattern, tag, `meta ${attribute}=${name}`);
}

function removeMeta(html, attribute, name) {
  const escaped = escapeRegExp(name);
  const pattern = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}=["']${escaped}["'])[^>]*>\\s*`,
    "gi",
  );
  return html.replace(pattern, () => "");
}

function replaceRequired(html, pattern, replacement, label) {
  if (!pattern.test(html))
    throw new Error(`Could not find ${label} in the HTML shell.`);
  return html.replace(pattern, () => replacement);
}

function replaceOrInsert(html, pattern, replacement, label) {
  let replaced = false;
  const result = html.replace(pattern, () => {
    if (replaced) return "";
    replaced = true;
    return replacement;
  });
  if (replaced) return result;
  if (!/<\/head>/i.test(html))
    throw new Error(`Could not find </head> to insert ${label}.`);
  return insertBeforeHeadEnd(html, replacement);
}

function insertBeforeHeadEnd(html, value) {
  if (!/<\/head>/i.test(html))
    throw new Error("Could not find </head> in the HTML shell.");
  return html.replace(/<\/head>/i, () => `${value}\n</head>`);
}

function notFoundHtml() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <meta name="description" content="This page could not be found." />
    <title>Page not found | gustavonline</title>
  </head>
  <body>
    <main><h1>Page not found</h1><p>This page could not be found.</p><p><a href="/">Return to Gustav Anderson’s homepage</a></p></main>
  </body>
</html>
`;
}

function jsonLd(url, page) {
  const personId = `${origin}/#person`;
  const onlinesourdoughId = "https://onlinesourdough.com/#organization";
  const arcitId = "https://arcitai.com/#organization";
  const graph = [
    {
      "@type": "Person",
      "@id": personId,
      name: "Gustav Anderson",
      alternateName: ["gustavonline", "Gustav Online", "online sourdough dad"],
      url: `${origin}/`,
      image: `${origin}/assets/gustav-portrait.jpg`,
      email: "hello@gustavonline.com",
      jobTitle: "Founder of onlinesourdough",
      description:
        "online sourdough dad. My girlfriend bakes sourdough, I stole her method to help businesses own their data and context. Based in Denmark.",
      knowsAbout: [
        "Business Operating Model",
        "Data and Context Architecture",
        "TOGAF Business Architecture",
        "AI Agents",
        "The Onlinesourdough Method",
      ],
      sameAs: [
        "https://www.youtube.com/@gustavonline",
        "https://www.linkedin.com/in/gustavandersonn/",
        "https://x.com/gustavonline",
        "https://github.com/gustavonline",
      ],
      worksFor: [{ "@id": onlinesourdoughId }],
    },
    {
      "@type": "Organization",
      "@id": onlinesourdoughId,
      name: "onlinesourdough",
      url: "https://onlinesourdough.com/",
      founder: { "@id": personId },
      sameAs: [
        "https://github.com/onlinesourdough",
        "https://starters.onlinesourdough.com/",
      ],
    },
    {
      "@type": "Organization",
      "@id": arcitId,
      name: "Arc’IT AI",
      url: "https://arcitai.com/",
      founder: { "@id": personId },
      sameAs: ["https://github.com/arcitai"],
    },
    {
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: "gustavonline",
      alternateName: "Gustav Anderson",
      url: `${origin}/`,
      description:
        "Personal desk, Monday letters and open-source projects by Gustav Anderson (online sourdough dad) in Denmark.",
      publisher: { "@id": personId },
    },
    {
      "@type": page.path === "" ? "ProfilePage" : "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: page.title,
      description: page.description,
      inLanguage: "en",
      isPartOf: { "@id": `${origin}/#website` },
      about: { "@id": personId },
      ...(page.path === "" ? { mainEntity: { "@id": personId } } : {}),
    },
    ...(page.path.startsWith("notes/")
      ? [
          {
            "@type": "BlogPosting",
            "@id": `${url}#article`,
            headline: page.title.replace(/ · gustavonline$/, ""),
            description: page.description,
            datePublished: page.lastmod,
            dateModified: page.lastmod,
            inLanguage: "en",
            author: { "@id": personId },
            publisher: { "@id": personId },
            mainEntityOfPage: { "@id": `${url}#webpage` },
            image: socialPreview,
          },
        ]
      : []),
  ];
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph })
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e");
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll('"', "&quot;");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
