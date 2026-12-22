import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { revealAll } from "./helpers";

/** NLBS 2027 Official Eligibility Criteria (convener, 21 Dec 2026). */
test.describe("eligibility page", () => {
  test("shows both programmes, the confirmed fee timeline and the applicant note", async ({ page }) => {
    await page.goto("/eligibility");
    await expect(
      page.getByRole("heading", { level: 1, name: "Official eligibility criteria" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Top 10 Live Pitch Arena" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nigeria 2.0 Talent Fund: 2027 cohort" })).toBeVisible();
    await expect(page.getByTestId("pitch-who")).toContainText(
      "registered in Nigeria with CAC and is at least 6 months old",
    );
    await expect(page.getByTestId("pitch-not")).toContainText("NGOs, churches and political campaigns");
    const timeline = page.getByRole("list", { name: "Pitch Arena timeline" });
    await expect(timeline).toContainText("28 February 2027, 11:59 PM WAT");
    await expect(timeline).toContainText("10 March 2027");
    await expect(page.getByTestId("fee-rule")).toContainText("no extension and no late payment");
    await expect(page.getByTestId("talent-who")).toContainText("Nigerian youth aged 18 to 35");
    await expect(page.getByText("1,867 were shortlisted")).toBeVisible();
    await expect(page.getByRole("list", { name: "Talent Fund process" })).toContainText("February 2027");
    await expect(page.getByTestId("applicant-note")).toContainText(
      "apply for the Nigeria 2.0 Talent Fund first",
    );
    await expect(page.getByRole("link", { name: "+234 909 159 9876" })).toHaveAttribute(
      "href",
      "https://wa.me/2349091599876",
    );
    await page.getByRole("link", { name: "Apply for the Pitch Arena" }).click();
    await expect(page).toHaveURL(/\/startup-pitch\/?#apply$/);
  });

  test("is in the footer and linked from the Pitch Arena page and the Talent Fund notice", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("footer").getByRole("link", { name: "Eligibility Criteria" })).toHaveAttribute(
      "href",
      /\/eligibility\/?$/,
    );
    await page.goto("/startup-pitch");
    await expect(page.getByRole("link", { name: "Read the official eligibility criteria" })).toBeVisible();
    await expect(page.getByTestId("fee-deadline")).toContainText(
      "Teams who do not pay by 10 March 2027 forfeit their slot",
    );
    await page.goto("/talentnigeria20");
    await expect(
      page.getByTestId("talent-intake").getByRole("link", { name: "Read the official eligibility criteria" }),
    ).toHaveAttribute("href", /\/eligibility\/?#talent-fund$/);
  });

  for (const width of [1440, 390]) {
    test(`axe @${width}px: no serious or critical violations`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/eligibility", { waitUntil: "networkidle" });
      await revealAll(page);
      const r = await new AxeBuilder({ page }).analyze();
      const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
});

test.describe("Pitch Arena form eligibility", () => {
  test("an unregistered startup is pointed to the Talent Fund; a fintech is asked for its licence", async ({
    page,
  }) => {
    await page.goto("/startup-pitch#apply");
    const form = page.locator('form[data-pitch="open"]');
    await form.locator("#f-cacStatus").selectOption("Not registered yet, or registration in progress");
    await expect(form.getByTestId("talent-fund-first")).toContainText(
      "apply for the Nigeria 2.0 Talent Fund first",
    );
    await expect(form.getByLabel(/Do you hold the licence/)).toHaveCount(0);
    await form.getByLabel(/^Sector/).selectOption("Fintech");
    await form.getByLabel(/Do you hold the licence/).selectOption("No, not yet");
    await expect(form.getByTestId("licence-needed")).toContainText(
      "need the licence or approval their sector requires",
    );
    await form.getByRole("button", { name: "Submit application" }).click();
    // Field-level: shown on submit even though the rest of the form is empty.
    await expect(form.locator("#f-cacStatus-error")).toContainText(
      "The Pitch Arena is for startups registered with CAC",
    );
  });
});
