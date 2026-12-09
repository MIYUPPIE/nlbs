/**
 * Registration discounts (convener, 9 Dec 2026): class prices stay, 20% off
 * early bird (15 Dec 2026 to 14 Jan 2027), 10% off mid (15 Jan to 14 Feb
 * 2027), full price late (15 Feb to 10 Mar 2027). What the site quotes must be
 * what the central backend charges.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  classPriceAt,
  delegateClasses,
  discountedPrice,
  pricingWindowAt,
  pricingWindows,
} from "@/data/registration-plan";
import { registrationClosure } from "@/lib/registration-window";

const lagos = (iso: string) => Date.parse(`${iso}+01:00`);
const PHP = join(__dirname, "..", "../central-backend/services/api/config/central.php");

describe("pricing windows", () => {
  it("are the convener's three windows, back to back", () => {
    expect(pricingWindows.map((w) => [w.key, w.discountPercent, w.fromIso, w.untilIso])).toEqual([
      ["early", 20, "2026-12-15", "2027-01-15"],
      ["mid", 10, "2027-01-15", "2027-02-15"],
      ["late", 0, "2027-02-15", "2027-03-11"],
    ]);
    for (let i = 1; i < pricingWindows.length; i++)
      expect(pricingWindows[i].fromIso).toBe(pricingWindows[i - 1].untilIso);
  });

  it("the last window ends when registration closes", () => {
    expect(lagos(`${pricingWindows.at(-1)!.untilIso}T00:00:00`)).toBe(
      Date.parse(registrationClosure.closesAt),
    );
  });

  it.each([
    ["2026-12-09T12:00:00", "early"], // before 15 Dec counts as early bird
    ["2027-01-14T23:59:59", "early"],
    ["2027-01-15T00:00:00", "mid"],
    ["2027-02-14T23:59:59", "mid"],
    ["2027-02-15T00:00:00", "late"],
    ["2027-03-10T23:59:59", "late"],
    ["2027-03-20T12:00:00", "late"],
  ])("%s Lagos is %s", (at, key) => {
    expect(pricingWindowAt(lagos(at)).key).toBe(key);
  });

  it("switches at Lagos midnight, not UTC midnight", () => {
    expect(pricingWindowAt(Date.parse("2027-01-14T23:00:00Z")).key).toBe("mid");
    expect(pricingWindowAt(Date.parse("2027-01-14T22:59:59Z")).key).toBe("early");
  });
});

describe("class prices by window", () => {
  it("VIP ₦200,000 early, ₦225,000 mid, ₦250,000 late; every class likewise", () => {
    const at = (iso: string) => delegateClasses.map((c) => classPriceAt(c, lagos(iso)).priceDisplay);
    expect(at("2026-12-20T10:00:00")).toEqual(["₦200,000", "₦160,000", "₦120,000", "₦80,000", "₦16,000"]);
    expect(at("2027-01-20T10:00:00")).toEqual(["₦225,000", "₦180,000", "₦135,000", "₦90,000", "₦18,000"]);
    expect(at("2027-02-20T10:00:00")).toEqual(["₦250,000", "₦200,000", "₦150,000", "₦100,000", "₦20,000"]);
  });

  it("shows the full price struck through only while a discount applies", () => {
    const vip = delegateClasses[0];
    expect(classPriceAt(vip, lagos("2026-12-20T10:00:00")).fullPriceDisplay).toBe("₦250,000");
    expect(classPriceAt(vip, lagos("2027-02-20T10:00:00")).fullPriceDisplay).toBeNull();
  });

  it("rounds like the backend's kobo maths", () => {
    expect(discountedPrice(250_000, 20)).toBe(200_000);
    expect(discountedPrice(33_333, 10)).toBe(Math.round(29_999.7));
  });
});

describe("the backend charges the same", () => {
  it.skipIf(!existsSync(PHP))("config central.nlbs_registration.pricing matches pricingWindows", () => {
    const php = readFileSync(PHP, "utf8");
    for (const w of pricingWindows) {
      expect(php).toMatch(
        new RegExp(
          `\\['key' => '${w.key}', 'label' => '${w.label}', 'discount' => ${w.discountPercent}, 'until' => '${w.untilIso} 00:00:00'\\]`,
        ),
      );
    }
  });
});

describe("the site shows the schedule", () => {
  const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
  it("on /register and the homepage registration band, and the form quotes the dated price", () => {
    expect(read("src/app/register/page.tsx")).toContain("<PricingSchedule");
    expect(read("src/components/sections/RegistrationSection.tsx")).toContain("<PricingSchedule");
    const form = read("src/components/forms/RegistrationForm.tsx");
    expect(form).toContain("classPriceAt(chosen, now)");
    expect(form).not.toMatch(/chosen\??\.priceDisplay/);
  });
});
