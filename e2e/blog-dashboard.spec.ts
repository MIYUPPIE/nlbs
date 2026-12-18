import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { revealAll } from "./helpers";

/**
 * Blog posts published from the dashboard, read from the backend in the
 * browser (e2e/servers/fake-central.mjs serves GET /api/v1/posts).
 */
const POSTS = "http://localhost:3299/api/v1/posts";

test.describe("NLBS Blog: dashboard posts", () => {
  test("the list merges dashboard posts newest first, keeps built-in slugs, drops bad items", async ({
    page,
  }) => {
    await page.goto("/blog");
    const feed = page.getByTestId("blog-feed");
    const dashboard = feed.locator('li[data-source="dashboard"]');
    await expect(dashboard).toHaveCount(1);
    await expect(feed.locator("li").first()).toContainText("Talent Fund portal reopens for fresh applicants");
    await expect(feed.locator("li").first()).toContainText("15 December 2026");
    // The built-in post keeps its slug; the dashboard copy never shows; the malformed item is dropped.
    await expect(feed.locator("li")).toHaveCount(4);
    await expect(feed).not.toContainText("Dashboard copy of a built-in post");
    await expect(
      page.getByRole("link", { name: /Startup Pitch Arena: applications are open/ }),
    ).toHaveAttribute("href", /^\/blog\/startup-pitch-arena-applications-open\/?$/);
    await expect(page.getByTestId("follow-nlbs")).toBeVisible();
  });

  test("a dashboard post opens at /blog/read/ with text, button, share links and the follow panel", async ({
    page,
  }) => {
    await page.goto("/blog");
    await page.getByRole("link", { name: "Talent Fund portal reopens for fresh applicants" }).click();
    await expect(page).toHaveURL(/\/blog\/read\/?\?p=talent-fund-portal-reopens$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Talent Fund portal reopens for fresh applicants",
    );
    const article = page.locator('article[data-post-state="ready"]');
    await expect(article).toContainText("Published 15 December 2026");
    await expect(article).toContainText("The Talent Fund portal opens again for fresh applicants.");
    // Typed tags are shown as text, not turned into HTML.
    await expect(article).toContainText("<b>Typed tags stay as text</b>");
    await expect(article.locator("b")).toHaveCount(0);
    await expect(article.getByRole("link", { name: "Read about the Talent Fund" })).toHaveAttribute(
      "href",
      /^\/talentnigeria20\/?$/,
    );
    const share = page.getByTestId("share-links");
    await expect(share.getByRole("link")).toHaveCount(4);
    await expect(share.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
      "href",
      new RegExp(encodeURIComponent("/blog/read/?p=talent-fund-portal-reopens").replace(/[?]/g, "\\?")),
    );
    await expect(page.getByTestId("follow-nlbs")).toBeVisible();
    await expect(page).toHaveTitle(/Talent Fund portal reopens for fresh applicants/);
  });

  test("an unknown, draft or scheduled post shows a plain not found with a link back", async ({ page }) => {
    await page.goto("/blog/read/?p=still-a-draft");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Post not found");
    await page.getByRole("link", { name: "All posts" }).click();
    await expect(page).toHaveURL(/\/blog\/?$/);

    await page.goto("/blog/read/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Post not found");
  });

  test("a built-in slug on the read page goes to the built-in post", async ({ page }) => {
    await page.goto("/blog/read/?p=startup-pitch-arena-applications-open");
    await expect(page).toHaveURL(/\/blog\/startup-pitch-arena-applications-open\/?$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Startup Pitch Arena: applications are open/,
    );
  });

  test("with the backend down, the blog shows its built-in posts and no error", async ({ page }) => {
    await page.route(`${POSTS}**`, (route) => route.abort("connectionrefused"));
    await page.goto("/blog");
    const feed = page.getByTestId("blog-feed");
    await expect(feed.locator("li")).toHaveCount(3);
    await expect(feed.locator('li[data-source="dashboard"]')).toHaveCount(0);
    // No error banner (Next's own route announcer is the only live region on the page).
    await expect(page.getByRole("region", { name: "Posts" })).not.toContainText(
      /error|could not|unavailable/i,
    );

    await page.goto("/blog/read/?p=talent-fund-portal-reopens");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Post not found");
  });

  test("the read page has no serious or critical accessibility problems", async ({ page }) => {
    await page.goto("/blog/read/?p=talent-fund-portal-reopens", { waitUntil: "networkidle" });
    await expect(page.locator('article[data-post-state="ready"]')).toBeVisible();
    await revealAll(page);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
});
