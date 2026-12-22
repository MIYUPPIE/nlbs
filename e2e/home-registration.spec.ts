import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { trackErrors } from "./helpers";

/**
 * Homepage delegate registration (src/components/sections/RegistrationSection.tsx),
 * on the build forced open. The visitor's clock is pinned so the days-left
 * count is deterministic.
 */

const lagos = (iso: string) => new Date(`${iso}+01:00`);

const serious = async (page: Page, include: string) =>
  (
    await new AxeBuilder({ page }).include(include).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
  ).violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => v.id);

test.describe("homepage registration", () => {
  test("sits straight after the hero, with the deadline and days left", async ({ page }) => {
    const errors = trackErrors(page);
    await page.clock.setFixedTime(lagos("2026-12-09T12:00:00"));
    await page.goto("/");
    const order = await page.evaluate(() =>
      [...document.querySelectorAll("main > section")]
        .slice(0, 4)
        .map((s) => s.id || s.getAttribute("aria-labelledby")),
    );
    // Then the Talent Fund 2027 intake (TalentIntakeSection), before the 2026 shortlist.
    expect(order).toEqual(["hero-title", "register", "talent-2027", "shortlist"]);

    const section = page.locator("#register");
    await expect(section.getByRole("heading", { level: 2, name: "Secure your seat" })).toBeVisible();
    await expect(section.getByText("Delegate registration is open")).toBeVisible();
    await expect(section.locator('time[datetime="2027-03-10"]')).toHaveText("10 March 2027");
    await expect(section.getByText(", 11:59pm")).toBeVisible();
    await expect(section.getByText(/three days before/)).toHaveCount(0);
    await expect(section.getByTestId("registration-days-left")).toHaveText("92 days left");
    await expect(section.getByText("Once vetted: your class, seat number and entry QR code.")).toBeVisible();
    await expect(section.getByText("Step 2: Get vetted")).toBeVisible();
    await expect(section.getByText(/\bpa(y|id)\b|paystack/i)).toHaveCount(0);

    // The hero repeats the deadline under its buttons.
    const hero = page.getByTestId("hero-registration-deadline");
    await expect(hero).toContainText("Delegate registration open until 10 March 2027");
    await expect(hero.getByTestId("registration-days-left")).toHaveText("92 days left");
    expect(errors).toEqual([]);
  });

  test("shows the discount schedule with today's window marked", async ({ page }) => {
    await page.clock.setFixedTime(lagos("2027-01-20T12:00:00"));
    await page.goto("/");
    const schedule = page.locator("#register").getByTestId("pricing-schedule");
    await expect(schedule.locator("li")).toHaveCount(3);
    await expect(schedule.locator('[data-window="mid"]')).toHaveAttribute("data-current", "true");
    await expect(schedule.locator('[data-window="early"]')).toContainText("20% off");
    await expect(schedule.locator('[data-window="late"]')).toContainText("Full price");
  });

  test("says 'Last day to register' on 10 March 2027", async ({ page }) => {
    await page.clock.setFixedTime(lagos("2027-03-10T18:00:00"));
    await page.goto("/");
    await expect(page.locator("#register").getByTestId("registration-days-left")).toHaveText(
      "Last day to register",
    );
  });

  test("the hero's Register button is above the fold on desktop and phone", async ({ page }) => {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const button = page
        .locator("#hero-title")
        .locator("..")
        .getByRole("link", { name: "Register for the Summit" });
      await expect(button, `${width}px`).toBeInViewport();
    }
  });

  test("the main button opens the form", async ({ page }) => {
    await page.goto("/");
    await page.locator("#register").getByRole("link", { name: "Choose your class" }).click();
    await expect(page).toHaveURL(/\/register\/?#request$/);
    await expect(page.getByRole("button", { name: "Choose your class to continue" })).toBeVisible();
  });

  test("a 'Register as' shortcut preselects the delegate type", async ({ page }) => {
    await page.goto("/");
    await page.locator("#register").getByRole("link", { name: "Investor", exact: true }).click();
    await expect(page).toHaveURL(/\/register\/?\?type=Investor#request$/);
    await expect(page.getByLabel(/Delegate Type/)).toHaveValue("Investor");
  });

  for (const width of [1440, 1024, 768, 390, 375]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await page.locator("#register").scrollIntoViewIfNeeded();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("has no serious accessibility violations", async ({ page }) => {
    await page.goto("/");
    await page.locator("#register").scrollIntoViewIfNeeded();
    expect(await serious(page, "#register")).toEqual([]);
    expect(await serious(page, '[data-testid="hero-registration-deadline"]')).toEqual([]);
  });
});
