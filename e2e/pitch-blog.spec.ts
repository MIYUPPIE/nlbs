import { expect, test } from "@playwright/test";

const CENTRAL = "http://localhost:3299";

test.describe("Startup Pitch Arena", () => {
  test("the page carries the brief and the form sends a complete application", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-09T11:00:00Z"));
    await page.goto("/startup-pitch");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Your prize is the investor in the room",
    );
    await expect(
      page.getByText("No late applications will be accepted after 28 February 2027.").first(),
    ).toBeVisible();
    await expect(page.getByRole("table")).toContainText("Traction and validation");
    await expect(page.getByRole("link", { name: /\+234 909 159 9876/ })).toHaveAttribute(
      "href",
      "https://wa.me/2349091599876",
    );

    const form = page.locator('form[data-pitch="open"]');
    await expect(form).toBeVisible();
    // Empty submit shows field errors.
    await form.getByRole("button", { name: "Submit application" }).click();
    await expect(form.getByRole("alert").first()).toBeVisible();

    const posted = page.waitForRequest(
      (r) => r.url() === `${CENTRAL}/api/v1/submissions` && r.method() === "POST",
    );
    await form.getByLabel(/Founder name/).fill("Amara Okafor");
    await form.getByLabel(/Email address/).fill("amara@farmlink.example");
    await form.getByLabel(/^Phone number/).fill("+234 803 000 1111");
    await form.getByLabel(/WhatsApp number/).fill("+234 803 000 1111");
    await form.getByLabel(/Startup name/).fill("FarmLink");
    await form.getByLabel(/Website or social link/).fill("https://farmlink.example");
    await form.locator("#f-cacStatus").selectOption("Registered with CAC");
    await form.getByLabel(/CAC registration number/).fill("RC1234567");
    await form.locator("#f-cacCertificate").setInputFiles({
      name: "farmlink-cac.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% farmlink cac\n%%EOF\n"),
    });
    await expect(form.getByTestId("cac-certificate-name")).toHaveText("farmlink-cac.pdf");
    await form.getByLabel(/How old is your startup/).selectOption("1 to 2 years");
    await form.getByLabel(/We are a business/).check();
    await form.getByLabel(/^Sector/).selectOption("Agritech / Food");
    await form
      .getByLabel(/The problem you solve/)
      .fill("Farmers lose much of their harvest before reaching buyers.");
    await form.getByLabel(/Your solution/).fill("A marketplace that books cold-chain pickup and pays fast.");
    await form.getByLabel(/Target market/).fill("Smallholder farmers in Lagos.");
    await form.getByLabel(/Business model/).fill("A commission on every order, plus a vendor fee.");
    await form.getByLabel(/Product stage/).selectOption("Live product or service with customers");
    await form.getByLabel(/Market validation/).selectOption("Paying customers");
    await form
      .getByRole("textbox", { name: /^Traction/ })
      .fill("1,200 farmers onboarded and 340 paying vendors so far.");
    await form.getByLabel(/Team size/).fill("9");
    await form.getByLabel(/Funding stage/).selectOption("Seed");
    await form.getByLabel(/How much are you seeking/).selectOption("₦10 million to ₦100 million");
    await form.getByLabel(/Funding raised/).fill("None yet");
    await form.getByLabel(/Founders and key roles/).fill("Amara (CEO), Tobi (CTO).");
    await form.getByLabel(/Investment you are seeking/).fill("₦50 million for equity");
    await form.getByLabel(/What you will use it for/).fill("Cold-chain vans for two new states.");
    await form.getByLabel(/pitch video link/).fill("https://youtu.be/example");
    await form.getByLabel(/will attend NLBS 2027 in person/).check();
    await form.getByLabel(/Exhibition Fee by/).check();
    await form.getByLabel(/information in this application is accurate/).check();
    // The deck: a PDF that covers the five areas, each ticked.
    await form.locator("#f-deck").setInputFiles({
      name: "farmlink-deck.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% farmlink deck\n%%EOF\n"),
    });
    await expect(form.getByTestId("deck-name")).toHaveText("farmlink-deck.pdf");
    const areas = form.getByTestId("deck-areas").getByRole("checkbox");
    await expect(areas).toHaveCount(6); // the five areas and "10 slides or fewer"
    for (const box of await areas.all()) await box.check();
    await expect(form.getByTestId("terms-link")).toHaveAttribute("href", /\/terms/);
    await form.getByLabel(/I have read and agree to the/).check();
    await form.getByRole("button", { name: "Submit application" }).click();

    const body = (await posted).postDataJSON();
    expect(body).toMatchObject({
      form: "pitch",
      startupName: "FarmLink",
      teamSize: 9,
      attendInPerson: true,
      acceptTerms: true,
      termsVersion: expect.any(String),
      deckCovers: ["problem", "solution", "traction", "team", "investment"],
      deck: { name: "farmlink-deck.pdf", type: "application/pdf" },
      cacCertificate: { name: "farmlink-cac.pdf", type: "application/pdf" },
      cacStatus: "Registered with CAC",
      fundingStage: "Seed",
      fundingBand: "₦10 million to ₦100 million",
      notForProfit: true,
      deckSlides: true,
      licence: "",
    });
    await expect(page.locator('[data-pitch="received"]')).toContainText("Application received");
  });

  test("after 28 February the form is replaced by the closed notice", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-03-01T00:30:00Z"));
    await page.goto("/startup-pitch");
    await expect(page.locator('[data-pitch="closed"]')).toContainText("Pitch Arena applications are closed");
    await expect(page.locator('form[data-pitch="open"]')).toHaveCount(0);
  });
});

test.describe("NLBS Blog", () => {
  test("lists posts, opens one, and offers share links and the follow panel", async ({ page }) => {
    await page.goto("/blog");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Summit news");
    await expect(page.getByTestId("follow-nlbs")).toContainText("@Nigeria20Summit");
    await page.getByRole("link", { name: /Startup Pitch Arena: applications are open/ }).click();
    await expect(page).toHaveURL(/\/blog\/startup-pitch-arena-applications-open\/?$/);
    const share = page.getByTestId("share-links");
    await expect(share.getByRole("link")).toHaveCount(4);
    await expect(share.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
      "href",
      /linkedin\.com\/sharing/,
    );
    await expect(page.getByRole("link", { name: "Read the full brief and apply" })).toHaveAttribute(
      "href",
      /\/startup-pitch\/?$/,
    );
  });
});
