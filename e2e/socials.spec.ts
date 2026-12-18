import { expect, test } from "@playwright/test";

/**
 * Social icons on the home page and the strategic pages (convener's update,
 * 18 Dec 2026). Profiles come from src/data/event.ts contact.socials.
 */
const PROFILES = [
  "https://www.facebook.com/hbcnigeria",
  "https://x.com/hbcnigeria",
  "https://wa.me/2349091599876",
];

for (const path of ["/", "/register", "/talentnigeria20", "/startup-pitch", "/talent", "/contact"]) {
  test(`${path} shows the follow strip with every profile`, async ({ page }) => {
    await page.goto(path);
    const strip = page.getByTestId("follow-strip");
    await strip.scrollIntoViewIfNeeded();
    await expect(strip).toBeVisible();
    for (const href of PROFILES) {
      const link = strip.locator(`a[href="${href}"]`);
      await expect(link, href).toBeVisible();
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("aria-label", /.+/);
    }
  });
}

test("the footer carries the icons on every page, the blog included", async ({ page }) => {
  for (const path of ["/", "/blog"]) {
    await page.goto(path);
    const footer = page.getByTestId("footer-social");
    await footer.scrollIntoViewIfNeeded();
    for (const href of PROFILES)
      await expect(footer.locator(`a[href="${href}"]`), `${path} ${href}`).toBeVisible();
  }
});

test("the blog aside links every profile", async ({ page }) => {
  await page.goto("/blog");
  const aside = page.getByTestId("follow-nlbs-links");
  await aside.scrollIntoViewIfNeeded();
  for (const href of PROFILES) await expect(aside.locator(`a[href="${href}"]`)).toBeVisible();
});

test("wide screens show the icons in the header", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto("/");
  const header = page.getByTestId("header-social");
  for (const href of PROFILES) await expect(header.locator(`a[href="${href}"]`)).toBeVisible();
});
