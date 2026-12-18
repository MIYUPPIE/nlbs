import { Mail } from "lucide-react";
import { contact, type SocialNetwork } from "@/data/event";
import { cn } from "@/lib/utils";

/**
 * Brand marks as inline SVG paths (lucide-react 1.x ships no brand icons).
 * 24x24 viewBox, filled with currentColor.
 */
export const SOCIAL_PATHS: Record<SocialNetwork, string> = {
  facebook:
    "M13.5 21v-8h2.7l.4-3.1h-3.1V8c0-.9.2-1.5 1.6-1.5H17V3.6c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.4H8v3.1h2.8V21h2.7z",
  x: "M17.8 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.3L5.6 21h-3l7.1-8.1L2.2 3h6.2l4.3 5.7L17.8 3zm-1 16.2h1.7L7.3 4.7H5.5l11.3 14.5z",
  instagram:
    "M12 7.4a4.6 4.6 0 100 9.2 4.6 4.6 0 000-9.2zm0 7.6a3 3 0 110-6 3 3 0 010 6zm4.8-8.9a1.1 1.1 0 100 2.2 1.1 1.1 0 000-2.2zM12 4.6c2.4 0 2.7 0 3.6.1 2.4.1 3.6 1.3 3.7 3.7.1.9.1 1.2.1 3.6s0 2.7-.1 3.6c-.1 2.4-1.3 3.6-3.7 3.7-.9.1-1.2.1-3.6.1s-2.7 0-3.6-.1c-2.4-.1-3.6-1.3-3.7-3.7-.1-.9-.1-1.2-.1-3.6s0-2.7.1-3.6C4.8 6 6 4.8 8.4 4.7c.9-.1 1.2-.1 3.6-.1zM12 3c-2.4 0-2.8 0-3.7.1C5 3.2 3.2 5 3.1 8.3 3 9.2 3 9.6 3 12s0 2.8.1 3.7c.1 3.3 1.9 5.1 5.2 5.2.9.1 1.3.1 3.7.1s2.8 0 3.7-.1c3.3-.1 5.1-1.9 5.2-5.2.1-.9.1-1.3.1-3.7s0-2.8-.1-3.7C20.8 5 19 3.2 15.7 3.1 14.8 3 14.4 3 12 3z",
  linkedin:
    "M6.9 8.8H3.6V20h3.3V8.8zM5.3 3.5a1.9 1.9 0 100 3.8 1.9 1.9 0 000-3.8zM20.4 13.6c0-3-.7-5.1-4.1-5.1-1.7 0-2.8.9-3.2 1.8V8.8H9.9V20h3.3v-5.5c0-1.5.3-2.9 2.1-2.9s1.8 1.7 1.8 3V20h3.3v-6.4z",
  youtube:
    "M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 002.4 7.2 26 26 0 002 12a26 26 0 00.4 4.8 2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8A26 26 0 0022 12a26 26 0 00-.4-4.8zM10 15V9l5.2 3-5.2 3z",
  tiktok:
    "M16.6 3h-3.1v12.4a2.7 2.7 0 11-2.7-2.7c.3 0 .5 0 .8.1V9.6a5.8 5.8 0 105 5.8V9.1a7.5 7.5 0 004.4 1.4V7.4a4.4 4.4 0 01-4.4-4.4z",
  whatsapp:
    "M12 2.5a9.4 9.4 0 00-8.1 14.2L2.5 21.5l4.9-1.3A9.4 9.4 0 1012 2.5zm0 17.2c-1.4 0-2.8-.4-4-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A7.8 7.8 0 1112 19.7zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.4 6.4 0 01-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 00-.7.3 2.8 2.8 0 00-.9 2.1 4.9 4.9 0 001 2.6 11.2 11.2 0 004.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1.1.1-1.2l-.4-.2z",
};

export function SocialIcon({ network, className }: { network: SocialNetwork; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={cn("size-5", className)}>
      <path d={SOCIAL_PATHS[network]} />
    </svg>
  );
}

/** Every channel the icon rows show: the profiles in event.ts `contact.socials`, then email. */
export function socialChannels(): {
  key: string;
  label: string;
  href: string;
  network: SocialNetwork | "email";
}[] {
  return [
    ...contact.socials.map((s) => ({ key: s.network, label: s.label, href: s.href, network: s.network })),
    ...(contact.email
      ? [
          {
            key: "email",
            label: `Email ${contact.email}`,
            href: `mailto:${contact.email}`,
            network: "email" as const,
          },
        ]
      : []),
  ];
}

/**
 * The row of social icons. `tone` picks colours for a navy ("dark") or a
 * light surface. Every icon is a labelled link (screen readers read the
 * network), opening outside profiles in a new tab.
 */
export function SocialLinks({
  tone = "dark",
  size = "md",
  className,
  testId = "social-links",
}: {
  tone?: "dark" | "light";
  size?: "sm" | "md";
  className?: string;
  testId?: string;
}) {
  return (
    <ul
      data-testid={testId}
      aria-label="NLBS on social media"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {socialChannels().map((c) => (
        <li key={c.key}>
          <a
            href={c.href}
            aria-label={c.label}
            title={c.label}
            data-network={c.network}
            {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={cn(
              "inline-flex items-center justify-center rounded-full border transition-colors",
              size === "sm" ? "size-9" : "size-11",
              tone === "dark"
                ? "border-white/20 text-white hover:border-gold hover:text-gold"
                : "border-line bg-white text-navy-950 hover:border-gold-ink hover:text-gold-ink",
            )}
          >
            {c.network === "email" ? (
              <Mail aria-hidden="true" className={size === "sm" ? "size-4" : "size-5"} />
            ) : (
              <SocialIcon network={c.network} className={size === "sm" ? "size-4" : "size-5"} />
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * A full-width "Follow NLBS" band for the home page and the key pages
 * (Talent Fund, Pitch Arena, registration, contact, blog).
 */
export function FollowStrip({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="follow-strip-title"
      data-testid="follow-strip"
      className={cn("bg-navy-950 py-10 text-white", className)}
    >
      <div className="mx-auto flex max-w-[88rem] flex-col gap-5 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <div>
          <h2 id="follow-strip-title" className="font-display text-2xl">
            Follow NLBS 2027
          </h2>
          <p className="mt-1 text-sm text-mist">
            Summit news, Talent Fund and Pitch Arena updates
            {contact.socialHandle ? `: ${contact.socialHandle}` : ""}.
          </p>
        </div>
        <SocialLinks tone="dark" />
      </div>
    </section>
  );
}
