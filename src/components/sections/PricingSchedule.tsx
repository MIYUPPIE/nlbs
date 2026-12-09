"use client";

import { useSyncExternalStore } from "react";
import { pricingWindowAt, pricingWindows } from "@/data/registration-plan";
import { cn } from "@/lib/utils";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}

/**
 * Early bird (20% off), mid (10% off) and late (full price) registration
 * windows (src/data/registration-plan.ts `pricingWindows`). The list is in the
 * static HTML; the "Now" marker is added on the visitor's clock after
 * hydration, because the static build cannot know today's date.
 */
export function PricingSchedule({
  tone = "dark",
  className,
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  const current = useSyncExternalStore(
    subscribe,
    () => pricingWindowAt(Date.now()).key,
    () => null,
  );
  const dark = tone === "dark";
  return (
    <ol
      data-testid="pricing-schedule"
      aria-label="Registration discounts"
      className={cn("grid gap-3 sm:grid-cols-3", className)}
    >
      {pricingWindows.map((w) => {
        const now = current === w.key;
        return (
          <li
            key={w.key}
            data-window={w.key}
            data-current={now || undefined}
            className={cn(
              "rounded-2xl border p-4",
              dark ? "border-white/15 bg-white/[0.04]" : "border-line bg-white",
              now && (dark ? "border-gold" : "border-gold-ink"),
            )}
          >
            <p
              className={cn(
                "flex items-center justify-between gap-2 text-xs font-semibold tracking-[0.16em] uppercase",
                dark ? "text-gold" : "text-gold-ink",
              )}
            >
              {w.label}
              {now && (
                <span className="rounded-full bg-gold px-2 py-0.5 text-[0.6rem] tracking-[0.12em] text-navy-950">
                  Now
                </span>
              )}
            </p>
            <p className={cn("mt-2 font-display text-2xl", dark ? "text-white" : "text-navy-950")}>
              {w.discountPercent > 0 ? `${w.discountPercent}% off` : "Full price"}
            </p>
            <p className={cn("mt-1 text-sm", dark ? "text-mist" : "text-muted")}>{w.period}</p>
          </li>
        );
      })}
    </ol>
  );
}
