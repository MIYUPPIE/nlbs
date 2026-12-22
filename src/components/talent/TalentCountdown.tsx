"use client";

import { useEffect, useState } from "react";
import { talentApplication as t } from "@/data/talent-application";
import { pad2 } from "@/lib/countdown";
import { windowCountdown, type WindowCountdown } from "@/lib/talent-form";
import { cn } from "@/lib/utils";

const units = [
  { key: "days", label: "Days" },
  { key: "hours", label: "Hours" },
  { key: "minutes", label: "Mins" },
  { key: "seconds", label: "Secs" },
] as const;

const heading = {
  upcoming: `Applications open ${t.portalOpens}`,
  open: `Applications close ${t.deadline}, 11:59 PM`,
} as const;

/**
 * Live Talent Fund 2027 countdown on the visitor's clock (Lagos time): to
 * 00:00 on 1 January 2027 while the portal is not open yet, then to the end
 * of 31 January 2027. Renders nothing once the window has closed. The static
 * HTML shows "--" until the first tick, so server and client markup agree.
 * NEXT_PUBLIC_TALENT_APPLICATIONS_OVERRIDE is honoured like TalentWindowGate.
 */
export function TalentCountdown({
  tone = "dark",
  className,
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  const [value, setValue] = useState<WindowCountdown | null>(null);

  useEffect(() => {
    const update = () =>
      setValue(windowCountdown(Date.now(), process.env.NEXT_PUBLIC_TALENT_APPLICATIONS_OVERRIDE));
    const first = requestAnimationFrame(update);
    const id = window.setInterval(update, 1000);
    return () => {
      cancelAnimationFrame(first);
      window.clearInterval(id);
    };
  }, []);

  if (value?.status === "closed") return null;

  const dark = tone === "dark";
  const c = value?.countdown;
  return (
    <div data-testid="talent-countdown" data-status={value?.status ?? "loading"} className={className}>
      <p className={cn("text-sm font-semibold", dark ? "text-gold" : "text-navy-950")}>
        {value ? heading[value.status] : `Applications open ${t.portalOpens}`}
      </p>
      <div
        role="timer"
        aria-live="off"
        aria-label={
          value && c
            ? `${c.days} days, ${c.hours} hours, ${c.minutes} minutes until Talent Fund applications ${value.status === "upcoming" ? "open" : "close"}`
            : "Talent Fund application countdown"
        }
        className={cn(
          "mt-3 grid max-w-md grid-cols-4 overflow-hidden rounded-2xl border",
          dark ? "border-white/15 bg-navy-950" : "border-line bg-white",
        )}
      >
        {units.map((u, i) => (
          <div
            key={u.key}
            className={cn(
              "flex min-w-0 flex-col items-center justify-center px-1 py-3 sm:px-2",
              i > 0 && (dark ? "border-l border-white/15" : "border-l border-line"),
            )}
          >
            <span
              aria-hidden="true"
              data-unit={u.key}
              className={cn(
                "font-display text-2xl leading-none tabular-nums sm:text-3xl",
                dark ? "text-white" : "text-navy-950",
              )}
            >
              {c ? pad2(c[u.key]) : "--"}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "mt-1.5 text-[0.6rem] font-semibold tracking-[0.08em] uppercase",
                dark ? "text-gold" : "text-gold-ink",
              )}
            >
              {u.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
