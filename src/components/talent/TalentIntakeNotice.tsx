import Link from "next/link";
import { Megaphone } from "lucide-react";
import { talentApplication as t } from "@/data/talent-application";
import { TalentCountdown } from "@/components/talent/TalentCountdown";
import { cn } from "@/lib/utils";

/**
 * The 2027 intake (convener, 18 Dec 2026): portal open 1 to 31 January 2027,
 * who can apply, and that 2026 applicants are carried forward. Shown wherever
 * the application dates are. `compact` keeps the title and who it is for.
 */
export function TalentIntakeNotice({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const i = t.intake;
  return (
    <aside
      aria-labelledby="talent-intake-title"
      data-testid="talent-intake"
      className={cn("flex gap-4 rounded-2xl border border-gold/40 bg-ivory p-5", className)}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-950 text-gold">
        <Megaphone aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 space-y-1.5">
        <h2 id="talent-intake-title" className="font-semibold text-navy-950">
          {i.title}
        </h2>
        {!compact && <p className="text-sm text-muted">{i.body}</p>}
        <p className="text-sm text-muted">{i.who}</p>
        <p className="text-sm font-medium text-navy-950">{i.carriedForward}</p>
        <TalentCountdown tone="light" className="pt-2" />
        <p className="text-sm">
          <Link
            href="/eligibility#talent-fund"
            className="font-semibold text-navy-700 underline underline-offset-2"
          >
            Read the official eligibility criteria
          </Link>
        </p>
      </div>
    </aside>
  );
}
