import { Megaphone } from "lucide-react";
import { event } from "@/data/event";
import { cn } from "@/lib/utils";

const r = event.reschedule;

/** Gold "New date" pill, placed next to the summit date wherever it is shown on navy. */
export function NewDateBadge({ className }: { className?: string }) {
  return (
    <span
      data-testid="new-date-badge"
      className={cn(
        "inline-flex shrink-0 items-center rounded-full bg-gold px-2 py-0.5 text-[0.6rem] leading-none font-bold tracking-[0.16em] whitespace-nowrap text-navy-950 uppercase",
        className,
      )}
    >
      {r.label}
    </span>
  );
}

/**
 * The new date on the homepage hero, on navy. The date only: no earlier date and
 * no further explanation (convener, 18 Dec 2026).
 */
export function NewDateNotice({ className }: { className?: string }) {
  return (
    <aside
      aria-labelledby="new-date-title"
      data-testid="new-date-notice"
      className={cn(
        "flex items-center gap-4 rounded-2xl border border-gold/40 bg-navy-950/70 p-4 sm:p-5",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold text-navy-950">
        <Megaphone aria-hidden="true" className="size-5" />
      </span>
      <h2 id="new-date-title" className="text-sm font-semibold text-white sm:text-base">
        {r.label}: <time dateTime={event.date.iso}>{event.date.display}</time>
      </h2>
    </aside>
  );
}
