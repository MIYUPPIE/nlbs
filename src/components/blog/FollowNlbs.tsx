import { contact } from "@/data/event";
import { SocialLinks } from "@/components/ui/SocialLinks";
import { cn } from "@/lib/utils";

/**
 * "Follow NLBS": every social profile in event.ts `contact.socials` (the
 * footer lists the same), then email. Adding a profile there links it here,
 * in the footer and on /contact at once.
 */
export function FollowNlbs({ className }: { className?: string }) {
  return (
    <div data-testid="follow-nlbs" className={cn("rounded-3xl bg-navy-950 p-8 text-white", className)}>
      <h2 className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Follow NLBS</h2>
      {contact.socialHandle && <p className="mt-4 font-display text-3xl">{contact.socialHandle}</p>}
      <p className="mt-2 text-sm text-mist">Summit news, speakers and Pitch Arena updates on our channels.</p>
      <SocialLinks className="mt-6" testId="follow-nlbs-links" />
    </div>
  );
}
