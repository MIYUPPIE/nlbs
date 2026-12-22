import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { trackErrors } from "./helpers";

/**
 * Talent Fund 2027 intake countdown (src/components/talent/TalentCountdown.tsx)
 * and the open-calls cards (src/components/sections/OpenCalls.tsx).
 *
 * The main e2e build forces the talent window open, so its countdown always
 * runs to the deadline (end of 31 January 2027). The @closed build does not
 * force the talent window, so there the visitor's clock decides: to opening
 * before 1 January, to the deadline in January, gone from 1 February.
 */

const lagos = (iso: string) => new Date(`${iso}+01:00`);

const units = (page: Page, scope: string) =>
  page.locator(scope).getByTestId("talent-countdown").first().locator("[data-unit]").allTextContents();

const serious = async (page: Page, include: string) =>
  (
    await new AxeBuilder({ page }).include(include).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
  ).violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => v.id);

test.describe("Talent Fund 2027 countdown (window forced open)", () => {
  test("homepage: intake section after registration, counting to the end of 31 January", async ({ page }) => {
    const errors = trackErrors(page);
    await page.clock.setFixedTime(lagos("2027-01-15T12:00:00"));
    await page.goto("/");
    const section = page.getByTestId("home-talent-intake");
    await expect(
      section.getByRole("heading", { level: 2, name: "Talent Fund portal reopens 1 to 31 January 2027" }),
    ).toBeVisible();
    await expect(section).toContainText("NYSC referrals are not part of this intake.");
    await expect(section).toContainText("you do NOT need to apply again");
    const countdown = section.getByTestId("talent-countdown");
    await expect(countdown).toHaveAttribute("data-status", "open");
    await expect(countdown).toContainText("Applications close 31 January 2027, 11:59 PM");
    // 15 Jan 12:00 to 1 Feb 00:00 WAT.
    await expect
      .poll(() => units(page, '[data-testid="home-talent-intake"]'))
      .toEqual(["16", "12", "00", "00"]);
    await expect(countdown.getByRole("timer")).toHaveAttribute(
      "aria-label",
      "16 days, 12 hours, 0 minutes until Talent Fund applications close",
    );
    await section.getByRole("link", { name: "Talent Fund portal" }).click();
    await expect(page).toHaveURL(/\/talentnigeria20\/?$/);
    expect(errors).toEqual([]);
  });

  test("the countdown ticks", async ({ page }) => {
    await page.clock.install({ time: lagos("2027-01-31T23:59:30") });
    await page.goto("/");
    // Page load runs on the fake clock too; pause at a known instant before reading.
    await page.clock.pauseAt(lagos("2027-01-31T23:59:49"));
    await page.clock.runFor(1000);
    await expect
      .poll(() => units(page, '[data-testid="home-talent-intake"]'))
      .toEqual(["00", "00", "00", "10"]);
    await page.clock.runFor(3000);
    await expect
      .poll(() => units(page, '[data-testid="home-talent-intake"]'))
      .toEqual(["00", "00", "00", "07"]);
  });

  test("open calls on inner pages: registration and the talent intake, side by side", async ({ page }) => {
    const errors = trackErrors(page);
    await page.clock.setFixedTime(lagos("2027-01-15T12:00:00"));
    for (const route of ["/blog/", "/about/", "/faq/", "/programme/", "/startup-pitch/", "/investment/"]) {
      await page.goto(route);
      const calls = page.getByTestId("open-calls");
      await expect(calls, route).toHaveCount(1);
      const reg = calls.getByTestId("open-calls-registration");
      await expect(reg, route).toContainText("Delegate registration is open");
      await expect(reg.locator('time[datetime="2027-03-10"]'), route).toHaveText("10 March 2027");
      await expect(reg.getByTestId("registration-days-left"), route).toHaveText("55 days left");
      await expect(reg.getByRole("link", { name: "Register for the Summit" }), route).toHaveAttribute(
        "href",
        /^\/register\/?$/,
      );
      await expect(
        calls.getByTestId("open-calls-talent").getByTestId("talent-countdown"),
        route,
      ).toHaveAttribute("data-status", "open");
    }
    expect(await serious(page, '[data-testid="open-calls"]')).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("talent pages and the eligibility page carry the countdown without repeating the talent card", async ({
    page,
  }) => {
    await page.clock.setFixedTime(lagos("2027-01-15T12:00:00"));
    for (const route of ["/talent/", "/eligibility/"]) {
      await page.goto(route);
      await expect(page.getByTestId("talent-countdown").first(), route).toBeVisible();
      await expect(page.getByTestId("open-calls-registration"), route).toBeVisible();
      await expect(page.getByTestId("open-calls-talent"), route).toHaveCount(0);
    }
    await page.goto("/talentnigeria20/");
    await expect(page.getByTestId("talent-intake").getByTestId("talent-countdown")).toBeVisible();
  });

  test("fits a phone screen", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/blog/");
    await page.getByTestId("open-calls").scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("unit labels never spill out of their cells, on a phone or in the narrow /talent column", async ({
    page,
  }) => {
    for (const width of [320, 375, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ["/talent/", "/talentnigeria20/", "/blog/", "/"]) {
        await page.goto(route);
        const spills = await page.$$eval('[data-testid="talent-countdown"] [role="timer"] > div', (cells) =>
          cells
            .filter((cell) => cell.getBoundingClientRect().width > 0)
            .flatMap((cell) =>
              [...cell.querySelectorAll("span")]
                .filter((s) => s.getBoundingClientRect().width > cell.clientWidth)
                .map((s) => s.textContent),
            ),
        );
        expect(spills, `${route} at ${width}px`).toEqual([]);
      }
    }
  });
});

test.describe("Talent Fund 2027 countdown on the visitor's clock @closed", () => {
  test("before 1 January it counts to the opening", async ({ page }) => {
    await page.clock.setFixedTime(lagos("2026-12-22T10:00:00"));
    await page.goto("/");
    const countdown = page.getByTestId("home-talent-intake").getByTestId("talent-countdown");
    await expect(countdown).toHaveAttribute("data-status", "upcoming");
    await expect(countdown).toContainText("Applications open 1 January 2027");
    await expect
      .poll(() => units(page, '[data-testid="home-talent-intake"]'))
      .toEqual(["09", "14", "00", "00"]);
    // Registration is closed in this build, so the inner-page card shows the talent intake alone.
    await page.goto("/blog/");
    await expect(page.getByTestId("open-calls-registration")).toHaveCount(0);
    await expect(page.getByTestId("open-calls-talent").getByTestId("talent-countdown")).toHaveAttribute(
      "data-status",
      "upcoming",
    );
  });

  test("during January it counts to the deadline", async ({ page }) => {
    await page.clock.setFixedTime(lagos("2027-01-01T00:00:01"));
    await page.goto("/");
    const countdown = page.getByTestId("home-talent-intake").getByTestId("talent-countdown");
    await expect(countdown).toHaveAttribute("data-status", "open");
    await expect
      .poll(() => units(page, '[data-testid="home-talent-intake"]'))
      .toEqual(["30", "23", "59", "59"]);
  });

  test("from 1 February the countdown is gone", async ({ page }) => {
    await page.clock.setFixedTime(lagos("2027-02-01T00:00:00"));
    await page.goto("/");
    await expect(page.getByTestId("home-talent-intake")).toBeVisible();
    await expect(page.getByTestId("talent-countdown")).toHaveCount(0);
  });
});
