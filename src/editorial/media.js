import posts from "./media.json";
export const media = ["linkedin", "x", "youtube"]
  .map(
    (id) =>
      posts
        .filter(
          (post) =>
            post.id === id &&
            (!post.date || Date.parse(post.date) <= Date.now()),
        )
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0],
  )
  .filter(Boolean);
