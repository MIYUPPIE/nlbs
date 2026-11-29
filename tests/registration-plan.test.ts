import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  arrival,
  classPayment,
  entryRoutes,
  preEventTimeline,
  registrationModel,
} from "@/data/registration-plan";

const APP = join(__dirname, "..", "src", "app");

describe("registration plan", () => {
  it("covers the plan's five delegate categories", () => {
    expect(entryRoutes.map((r) => r.category)).toEqual([
      "Stakeholders & Sponsors",
      "Government",
      "Corporate C-Suite",
      "Investors, DFIs & Tech",
      "Media",
    ]);
  });

  it("every route action points at a real page", () => {
    for (const r of entryRoutes) {
      if (!r.action) continue;
      const path = r.action.href.split("?")[0];
      expect(existsSync(join(APP, path, "page.tsx")), r.action.href).toBe(true);
    }
  });

  it("timeline runs from vetting to the day before", () => {
    expect(preEventTimeline.map((t) => t.when)).toEqual([
      "When you are vetted",
      "7 days before",
      "2 days before",
      "1 day before",
    ]);
  });

  it("publishes no registration-open time (convener removed it)", () => {
    expect(Object.keys(arrival)).not.toContain("registrationOpens");
    const page = readFileSync(join(APP, "register", "page.tsx"), "utf8");
    expect(page).not.toMatch(/registration opens|[78]:[03]0 ?AM/i);
  });

  it("sends nothing by WhatsApp (convener: email, and SMS the day before)", () => {
    expect(preEventTimeline.map((t) => t.channel)).toEqual(["Email", "Email", "Email", "SMS"]);
  });

  it("sends the QR code by email, not WhatsApp", () => {
    expect(preEventTimeline.find((t) => t.what.includes("QR code"))?.channel).toBe("Email");
    expect(arrival.bring.join(" ")).toMatch(/QR code \(in your confirmation email/);
  });

  it("states there is no on-site registration", () => {
    expect(arrival.noOnSite).toMatch(/no on-site registration/i);
  });

  // Convener, 29 Nov 2026: /register says VET/VETTED, not PAY/PAID. Only the
  // step-2 checkout (price, "Continue to payment", Paystack) still names payment.
  it("general register copy says vetted, never pay or paid", () => {
    const PAY = /\bpa(y|id|ying|yment)\b/i;
    const copy = [
      registrationModel.heading,
      registrationModel.lead,
      classPayment.confirmed,
      ...entryRoutes.map((r) => r.approval),
      ...preEventTimeline.map((t) => t.when),
      ...arrival.bring,
      arrival.noOnSite,
    ];
    for (const line of copy) expect(line, line).not.toMatch(PAY);
    expect(registrationModel.heading).toMatch(/vetted/i);
    expect(entryRoutes.filter((r) => r.approval === "Confirmed when vetted")).toHaveLength(2);
    expect(arrival.noOnSite).toMatch(/vetted seat/);
    const page = readFileSync(join(APP, "register", "page.tsx"), "utf8");
    expect(page).not.toMatch(PAY);
    // Homepage registration steps (convener, 29 Nov 2026: vetted there too).
    const home = readFileSync(
      join(__dirname, "..", "src", "components", "sections", "RegistrationSection.tsx"),
      "utf8",
    );
    expect(home).not.toMatch(PAY);
    expect(home).not.toMatch(/paystack/i);
    expect(home).toMatch(/title: "Get vetted"/);
  });
});
