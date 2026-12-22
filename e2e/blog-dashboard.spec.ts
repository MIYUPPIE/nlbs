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
    await expect(dashboard).toHaveCount(2);
    // Newest first: the 15 December post above the 14 December one.
    await expect(dashboard.first()).toContainText("Talent Fund portal reopens for fresh applicants");
    await expect(dashboard.first()).toContainText("15 December 2026");
    await expect(dashboard.nth(1)).toContainText("The NLBS 2027 flyer is out");
    // The built-in post keeps its slug; the dashboard copy never shows; the malformed item is dropped.
    const builtIn = await feed.locator('li[data-source="built-in"]').count();
    expect(builtIn).toBeGreaterThan(0);
    await expect(feed.locator("li")).toHaveCount(builtIn + 2);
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
    await expect(feed.locator("li").first()).toBeVisible();
    await expect(feed.locator('li[data-source="dashboard"]')).toHaveCount(0);
    await expect(feed.locator("li")).toHaveCount(await feed.locator('li[data-source="built-in"]').count());
    await expect(feed.locator("img")).toHaveCount(0);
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

  test("a post with a flyer shows it whole on the list and on the post, then pictures and a PDF", async ({
    page,
  }) => {
    await page.goto("/blog");
    const card = page.getByTestId("blog-feed").locator('li[data-source="dashboard"]', {
      hasText: "The NLBS 2027 flyer is out",
    });
    const flyer = card.getByRole("img", { name: /NLBS 2027 flyer: Monday 15 March 2027/ });
    await expect(flyer).toBeVisible();
    await expect(flyer).toHaveAttribute("width", "540");
    await expect(flyer).toHaveAttribute("height", "675");
    expect(await flyer.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(540);
    // Shown whole: never cropped.
    await expect(flyer).toHaveCSS("object-fit", "contain");
    // Text-only posts keep their plain card.
    await expect(
      page
        .getByTestId("blog-feed")
        .locator('li[data-source="dashboard"]', { hasText: "Talent Fund" })
        .locator("img"),
    ).toHaveCount(0);

    await card.getByRole("link", { name: "The NLBS 2027 flyer is out" }).click();
    await expect(page).toHaveURL(/\/blog\/read\/?\?p=nlbs-2027-flyer$/);
    const article = page.locator('article[data-post-state="ready"]');
    const cover = article.getByTestId("post-cover").getByRole("img");
    await expect(cover).toHaveAttribute("alt", /Eko Convention Centre/);
    await expect(cover).toHaveAttribute("loading", "eager");
    await expect(cover).toHaveCSS("object-fit", "contain");
    // The flyer comes before the text; pictures and the PDF after it.
    const order = await article.evaluate((el) =>
      [
        el.querySelector('[data-testid="post-cover"]'),
        Array.from(el.querySelectorAll("p")).find((p) => p.textContent?.includes("Share the flyer")),
        el.querySelector('[data-testid="post-gallery"]'),
        el.querySelector('[data-testid="post-attachments"]'),
      ].map((n) => (n ? Array.from(el.querySelectorAll("*")).indexOf(n) : -1)),
    );
    expect(order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1]))).toBe(true);

    const gallery = article.getByTestId("post-gallery");
    await expect(gallery.getByRole("img")).toHaveCount(2); // the off-host picture is dropped
    await expect(page.getByAltText("Should never show")).toHaveCount(0);
    const hall = gallery.getByRole("img", { name: "The hall before doors open" });
    await expect(hall).toHaveAttribute("loading", "lazy");
    await expect(hall).toHaveAttribute("width", "600");
    // Tapping a picture opens it full size.
    const link = gallery.getByRole("link", { name: /The hall before doors open/ });
    await expect(link).toHaveAttribute("href", /\/blog-media\/posts\/01JFE2EHALL000000000000002\.png$/);
    await expect(link).toHaveAttribute("target", "_blank");

    const files = article.getByTestId("post-attachments");
    const pdf = files.getByRole("link", { name: /NLBS 2027 programme/ });
    await expect(pdf).toContainText("PDF, 240 KB");
    const [download] = await Promise.all([page.waitForEvent("download"), pdf.click()]);
    expect(download.suggestedFilename()).toBe("NLBS 2027 programme.pdf");
  });

  test("the post with media has no serious or critical accessibility problems", async ({ page }) => {
    await page.goto("/blog/read/?p=nlbs-2027-flyer", { waitUntil: "networkidle" });
    await expect(page.getByTestId("post-gallery")).toBeVisible();
    await revealAll(page);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);

    await page.goto("/blog", { waitUntil: "networkidle" });
    await expect(page.getByRole("img", { name: /NLBS 2027 flyer/ })).toBeVisible();
    await revealAll(page);
    const list = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(list.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
});
