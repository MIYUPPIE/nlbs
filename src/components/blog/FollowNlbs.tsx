import { ArrowUpRight } from "lucide-react";
import { contact } from "@/data/event";
import { followChannels } from "@/data/blog";
import { cn } from "@/lib/utils";

/**
 * "Follow NLBS": every social profile in event.ts `contact.socials` (the
 * footer lists the same), then email. Adding a profile there links it here,
 * in the footer and on /contact at once.
 */
export function FollowNlbs({ className }: { className?: string }) {
  const channels = followChannels();
  return (
    <div data-testid="follow-nlbs" className={cn("rounded-3xl bg-navy-950 p-8 text-white", className)}>
      <h2 className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Follow NLBS</h2>
      {contact.socialHandle && <p className="mt-4 font-display text-3xl">{contact.socialHandle}</p>}
      <p className="mt-2 text-sm text-mist">Summit news, speakers and Pitch Arena updates on our channels.</p>
      <ul className="mt-6 flex flex-wrap gap-2">
        {channels.map((c) => (
          <li key={c.href}>
            <a
              href={c.href}
              {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-sm font-medium transition-colors hover:border-gold hover:text-gold"
            >
              {c.label}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
