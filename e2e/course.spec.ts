import { expect, test } from "@playwright/test";
import { courseConfirmation } from "../worker/course";
import type { Env } from "../worker/types";

test("the inbox link stays inert until a same-origin confirmation POST", async ({ page }) => {
  const endpoint = "https://gustavonline-api.gustavonline.workers.dev/course/confirm";
  const token = "a".repeat(64);
  const env = {
    KIT_API_KEY: "unused", COURSE_ENROLLMENTS: {}, COURSE_DRAFT_IDS: "11,12,13",
    COURSE_MODE: "pilot", COURSE_TEST_EMAIL: "owner@example.com",
  } as unknown as Env;
  const posts: { origin?: string; data: string | null }[] = [];
  await page.route("**/*", async route => {
    const req = route.request();
    if (req.url().split("#")[0] !== endpoint) return route.abort();
    if (req.method() === "GET") {
      const response = await courseConfirmation(new Request(endpoint), env);
      await route.fulfill({ headers: Object.fromEntries(response.headers), body: await response.text() });
    } else {
      posts.push({ origin: req.headers().origin, data: req.postData() });
      await route.fulfill({ contentType: "text/html", body: "<p>Confirmed</p>" });
    }
  });
  await page.goto(endpoint + "#" + token);
  await expect(page.getByRole("button")).toBeEnabled();
  expect(posts).toHaveLength(0);
  await page.getByRole("button").click();
  await expect(page.getByText("Confirmed")).toBeVisible();
  expect(posts).toEqual([{ origin: new URL(endpoint).origin, data: "token=" + token }]);
});
