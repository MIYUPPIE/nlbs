export type NavLink = { label: string; href: string };

/** Talent Fund final shortlist. Linked from /talent, /talentnigeria20 (once closed), the drawer and the footer; noindex. */
export const shortlistPath = "/talentnigeria20/shortlist";

/** Desktop header links, in the order given by the brief, then Pitch Arena and Blog (convener, 9 Dec 2026), then FAQ. */
export const primaryNav: NavLink[] = [
  { label: "About", href: "/about" },
  { label: "Programme", href: "/programme" },
  { label: "Speakers", href: "/speakers" },
  { label: "Investment", href: "/investment" },
  { label: "Talent", href: "/talent" },
  { label: "Technology", href: "/technology" },
  { label: "Partners", href: "/partners" },
  { label: "Pitch Arena", href: "/startup-pitch" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/faq" },
];

/** Mobile drawer adds the secondary pages. */
export const mobileNav: NavLink[] = [
  ...primaryNav,
  { label: "Innovation Exhibition", href: "/exhibition" },
  { label: "Talent Fund Application", href: "/talentnigeria20" },
  { label: "Talent Fund Shortlist", href: shortlistPath },
  { label: "Eligibility Criteria", href: "/eligibility" },
  { label: "Contact", href: "/contact" },
];

export const footerNav: NavLink[] = [
  { label: "About", href: "/about" },
  { label: "Programme", href: "/programme" },
  { label: "Speakers", href: "/speakers" },
  { label: "Investment", href: "/investment" },
  { label: "Talent", href: "/talent" },
  { label: "Technology", href: "/technology" },
  { label: "Partners", href: "/partners" },
  { label: "Registration", href: "/register" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

export const footerSecondaryNav: NavLink[] = [
  { label: "Talent Fund Application", href: "/talentnigeria20" },
  { label: "Talent Fund Shortlist", href: shortlistPath },
  { label: "Startup Pitch Arena", href: "/startup-pitch" },
  { label: "Eligibility Criteria", href: "/eligibility" },
  { label: "Innovation Exhibition", href: "/exhibition" },
];

/** Footer legal row. Paths come from the privacy policy contract (src/data/legal.json). */
export const legalNav: NavLink[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Cookie Policy", href: "/cookies" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Privacy Request", href: "/privacy/request" },
  { label: "Photo Credits", href: "/credits" },
];

/** Every public route. Drives the sitemap and route tests. */
export const allRoutes = [
  "/",
  "/about",
  "/programme",
  "/speakers",
  "/investment",
  "/talent",
  "/technology",
  "/startup-pitch",
  "/eligibility",
  "/blog",
  "/exhibition",
  "/partners",
  "/register",
  "/contact",
  "/faq",
  "/talentnigeria20",
  "/privacy",
  "/privacy/request",
  "/cookies",
  "/terms",
  "/credits",
] as const;
