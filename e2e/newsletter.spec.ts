import { expect, test } from "@playwright/test";
import {
  issueResponseHeaders,
  renderIssue,
} from "../worker/newsletter-renderer";

const api = "https://gustavonline-api.gustavonline.workers.dev";
const post = {
  title: "A useful note",
  summary: "A lesson from the work.",
  date: "2026-11-22",
  url: "https://gustavonline.com/notes/a-useful-note",
};

test.beforeEach(async ({ page }) => {
  // Exercise the production host guard and real production bundle, with EVERY
  // request intercepted. Only the local preview server is contacted.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === api && url.pathname === "/posts") {
      expect(url.searchParams.get("format")).toBe("newsletter");
      await route.fulfill({ json: { posts: [post] } });
      return;
    }
    if (url.origin === api && url.pathname === "/media") {
      await route.fulfill({ json: { posts: [] } });
      return;
    }
    if (url.origin === api && url.pathname === "/newsletter") {
      expect(route.request().method()).toBe("POST");
      expect(route.request().postDataJSON()).toEqual({
        email: "reader@example.com",
        source: "gustavonline",
      });
      await route.fulfill({ json: { ok: true } });
      return;
    }
    if (url.origin === "https://gustavonline.com") {
      if (url.pathname === "/notes/a-useful-note") {
        await route.fulfill({
          headers: issueResponseHeaders,
          body: renderIssue(
            {
              ...post,
              body: [
                {
                  type: "paragraph",
                  paragraph: {
                    rich_text: [{ plain_text: "A complete newsletter body." }],
                  },
                },
              ],
            },
            url.origin,
          ),
        });
        return;
      }
      const response = await route.fetch({
        url: `http://127.0.0.1:4181${url.pathname}${url.search}`,
      });
      await route.fulfill({ response });
      return;
    }
    throw new Error(`Unexpected external request: ${url.origin}`);
  });
});

test.afterEach(async ({ page }) => {
  // The legacy redirect can leave asset handlers running after the assertions.
  // Drain them before Playwright disposes their API responses and page context.
  await page.unrouteAll({ behavior: "wait" });
});

test("the exported week 47 letter has its real body and four working photos", async ({
  page,
}, testInfo) => {
  const response = await page.goto("/notes/uge-47-brief/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A 30-inch Cinema Display and a week on Notion",
  );
  await expect(page.locator("article")).toContainText(
    "Monday evening in Denmark.",
  );
  await expect(page.locator("article")).toContainText(
    "/Gustav, Denmark, 21:00",
  );
  await expect(page.locator("article img")).toHaveCount(4);
  await expect
    .poll(() =>
      page
        .locator("article img")
        .evaluateAll((images) =>
          images.every(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0,
          ),
        ),
    )
    .toBe(true);
  await expect(page.locator("body")).not.toContainText("Dine noter");
  await expect(page.locator("body")).not.toContainText("Not for posting as-is");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://gustavonline.com/notes/uge-47-brief/",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `output/playwright/week47-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

for (const entry of ["/newsletter/", "/newsletter", "/newsletter#bookshelf"]) {
  test(`signup from ${entry} confirms beside the visible bookshelf`, async ({
    page,
  }, testInfo) => {
    await page.goto(entry);
    await page
      .getByRole("textbox", { name: "Email address" })
      .fill("reader@example.com");
    await page.getByRole("button", { name: "Subscribe", exact: true }).click();
    await expect(page).toHaveURL(
      "https://gustavonline.com/newsletter#bookshelf",
    );
    await expect(
      page.getByRole("status").filter({ hasText: "You are on the list" }),
    ).toBeInViewport();
    await expect(
      page.getByRole("button", { name: "Subscribe", exact: true }),
    ).toBeEnabled();
    await expect(
      page.getByRole("textbox", { name: "Email address" }),
    ).toHaveValue("");
    await expect(page.locator(".signup form")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    await expect(
      page.getByRole("heading", { name: "Archive", exact: true }),
    ).toBeInViewport();
    await page.getByRole("button", { name: "List", exact: true }).click();
    await expect(page.locator(".edition")).toHaveCount(5);
    await expect(page.locator(".edition").last()).toHaveAttribute(
      "href",
      post.url,
    );
    await page.screenshot({
      path: `output/playwright/signup-${testInfo.project.name}.png`,
    });
    await page.getByRole("button", { name: /Switch to dark/ }).click();
    await page.screenshot({
      path: `output/playwright/signup-${testInfo.project.name}-dark.png`,
    });
  });
}

test("successful signup is acknowledged even when session storage is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Storage blocked");
    };
  });
  await page.goto("/newsletter");
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("reader@example.com");
  await page.getByRole("button", { name: "Subscribe", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "You are on the list" }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Subscribe", exact: true }),
  ).toBeEnabled();
});

test("a failed acknowledgement retains the email and shows no success", async ({
  page,
}) => {
  await page.route(`${api}/newsletter`, (route) =>
    route.fulfill({ status: 502, json: { error: "Unavailable" } }),
  );
  await page.goto("/newsletter/");
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("reader@example.com");
  await page.getByRole("button", { name: "Subscribe", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "could not be completed" }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Email address" }),
  ).toHaveValue("reader@example.com");
  await expect(
    page.getByText("You are on the list.", { exact: false }),
  ).toHaveCount(0);
});

test("a failed second signup keeps its error in view", async ({ page }) => {
  await page.goto("/newsletter");
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("reader@example.com");
  await page.getByRole("button", { name: "Subscribe", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "You are on the list" }),
  ).toBeInViewport();
  await page.route(`${api}/newsletter`, (route) =>
    route.fulfill({ status: 502, json: { error: "Unavailable" } }),
  );
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("reader@example.com");
  await page.getByRole("button", { name: "Subscribe", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "could not be completed" }),
  ).toBeInViewport();
  await expect(
    page.getByRole("textbox", { name: "Email address" }),
  ).toHaveValue("reader@example.com");
});

test("the old thank-you URL returns to the shelf without inventing a receipt", async ({
  page,
}) => {
  await page.goto("/newsletter/thank-you/");
  await expect(page).toHaveURL("https://gustavonline.com/newsletter#bookshelf");
  await expect(
    page.getByRole("heading", { name: "Archive", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByText("You are on the list.", { exact: false }),
  ).toHaveCount(0);
});

test("the rendered issue is readable and links back to the Bookshelf", async ({
  page,
}, testInfo) => {
  const cspErrors: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /content.security.policy/i.test(message.text())
    )
      cspErrors.push(message.text());
  });
  await page.goto("/notes/a-useful-note");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(post.title);
  await expect(page.getByRole("article")).toContainText(
    "A complete newsletter body.",
  );
  await expect(
    page.getByRole("link", { name: "The Bookshelf" }),
  ).toHaveAttribute("href", "https://gustavonline.com/newsletter#bookshelf");
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.fonts.check("400 18px Figtree")),
  ).toBe(true);
  expect(cspErrors).toEqual([]);
  await page.screenshot({
    path: `output/playwright/issue-${testInfo.project.name}.png`,
  });
});

test("the horizontal shelf scrolls and switches to an accessible list", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/newsletter/");
  await expect(page.locator(".edition")).toHaveCount(5);
  await page.getByRole("button", { name: "Older letters" }).click();
  await expect
    .poll(() => page.locator(".shelf-row").evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "List", exact: true }).click();
  await expect(page.locator(".compact")).toHaveCount(5);
  await expect(page.locator(".edition").first()).toHaveAttribute(
    "href",
    "/notes/uge-50-brief/",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("all reviewed letters survive a feed outage", async ({ page }) => {
  await page.route(api + "/posts*", (route) => route.fulfill({ status: 503 }));
  await page.goto("/newsletter/");
  await expect(page.locator(".edition")).toHaveCount(4);
  for (const week of [48, 49, 50]) {
    await page.goto("/notes/uge-" + week + "-brief/");
    await expect(page.locator("article p").first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "All letters" }),
    ).toHaveAttribute("href", "/newsletter/#bookshelf");
  }
});
test("the personal homepage has one journey and no offers rail", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".portal")).toHaveAttribute(
    "href",
    "https://onlinesourdough.com/",
  );
  await expect(page.locator(".portrait")).toBeVisible();
  await expect(page.locator(".architecture-map li")).toHaveCount(3);
  await expect(page.locator(".with-offers")).toHaveCount(0);
});

test("legacy newsletter links open the archive", async ({ page }) => {
  await page.goto("/?spa=/newsletter");
  await expect(page.locator("#archive-title")).toHaveText("Archive");
});
