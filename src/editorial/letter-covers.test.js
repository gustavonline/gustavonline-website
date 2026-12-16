import { test } from "vitest";
import assert from "node:assert/strict";
import { archive, design } from "./letter-covers";
import reviewed from "./index.json";
const post = (slug, title) => ({
  title,
  summary: "",
  date: "2026-10-12",
  url: "https://gustavonline.com/notes/" + slug,
});
const response = (posts) => ({ ok: true, json: async () => ({ posts }) });

test("the four reviewed editions need no cover fields", () => {
  const covers = reviewed.map(design);
  assert.deepEqual(
    covers.map((c) => c.coverTitle),
    ["Slow thinking", "My AI council", "Turning 27", "Cinema Display"],
  );
  assert.deepEqual(
    covers.map((c) => c.cover),
    ["notebook", "council", "camera", "display"],
  );
});
test("new public letters join the shelf without duplicates or a size limit", async () => {
  const future = { ...post("future", "Future issue"), date: "2999-01-01" };
  const other = {
    ...post("bad", "Unexpected host"),
    url: "https://other.example/notes/bad",
  };
  const posts = Array.from({ length: 120 }, (_, i) =>
    post("issue-" + i, "Wandering under the stars"),
  );
  const editions = await archive(reviewed, async () =>
    response([...posts, other, future, null, post(reviewed[0].slug, "Copy")]),
  );
  assert.equal(editions.length, 124);
  assert.equal(editions[0].local, true);
  assert.equal(editions.filter((e) => e.cover === "landscape").length, 120);
  assert.equal(new Set(editions.map((e) => e.seed)).size, 124);
  assert.deepEqual(
    editions[0],
    (await archive(reviewed, async () => response([])))[0],
  );
});
test("a date-only Notion title gets a motif from the public article", async () => {
  const [book] = await archive([], async (url) =>
    url.includes("/posts?")
      ? response([post("autumn", "Newsletter · uge 42 (12-18. okt. 2026)")])
      : {
          ok: true,
          text: async () =>
            "<header>My AI council</header><article><p>I found a paper notebook.</p></article>",
        },
  );
  assert.equal(book.coverTitle, "Paper notebook");
  assert.equal(book.cover, "notebook");
  assert(!("sample" in book));
});
test("a public emoji wins and repeated topics get stable, different artwork", () => {
  const first = { slug: "october", title: "🎧 Writing music" };
  assert.equal(design(first).cover, "audio");
  assert.equal(design({ ...first, title: "📷 Writing music" }).cover, "camera");
  assert.deepEqual(design(first), design(first));
  assert.notEqual(
    design(first).seed,
    design({ ...first, slug: "november" }).seed,
  );
});
