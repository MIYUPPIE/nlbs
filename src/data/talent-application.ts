import type { IconName } from "@/components/ui/Icon";

/**
 * Applicant-facing Talent Fund details. Sources: youth application form PDF
 * (tracks, requirements, deadline) and FAQ Q16-Q22, Q31. The form itself
 * lives at /talentnigeria20 (src/lib/talent-form.ts); its scoring is computed
 * server-side for reviewers and never shown to applicants. "From April
 * 2026" in the form contradicts the deadline and is omitted.
 */
export const talentApplication = {
  heading: "Apply to the Nigeria 2.0 Talent Fund",
  lead: "We are selecting 10,000 young Nigerians for skills, jobs and capital. The application takes about 4 minutes and no payment is required.",
  portal: "/talentnigeria20",
  portalOpens: "1 January 2027",
  deadline: "31 January 2027",
  deadlineIso: "2027-01-31",
  /**
   * Convener's Talent Fund update and website brief (18 Dec 2026): the portal
   * reopens for the next cohort, 1 to 31 January 2027, toward the initial
   * 10,000 youth target. Fresh applicants only; FUNAAB, NITDA and BOI
   * referrals and open applicants; NYSC is excluded. 2026 applicants are
   * carried forward. The 2026 intake ran 1 October to 10 November 2026.
   */
  intake: {
    title: "Talent Fund portal reopens 1 to 31 January 2027",
    body: "The Nigeria 2.0 Talent Fund continues to NLBS 2027, and the registration portal reopens for the next cohort toward our initial 10,000 Nigerian youth. It opens on 1st January 2027 and closes on 31st January 2027. No extension after 31st January 2027, to allow us to screen, verify, and match applicants fairly before the Summit.",
    who: "This intake is for fresh applicants referred by FUNAAB, NITDA or BOI, and for open applicants. NYSC referrals are not part of this intake.",
    carriedForward:
      "If you have already applied, you do NOT need to apply again. Your application will be carried forward.",
    promise: "Same Fund. Same Vision. More Time To Build It Better.",
    shareIn: "What we have will be shared fairly among qualified beneficiaries in Skill, Capital or Jobs.",
    previousWindow: "1 October to 10 November 2026",
    announcedIso: "2026-12-18",
  },
  eligibility: [
    "Nigerians aged 18 to 35, from all 36 states and the FCT",
    "Commit 5 hours per week for 12 weeks",
    "Training is free for beneficiaries",
  ],
  allocation: [
    { value: 5000, label: "Skilled", detail: "12 weeks of intensive training" },
    { value: 3000, label: "Placed", detail: "6-month paid internships or jobs with partner companies" },
    { value: 2000, label: "Funded", detail: "N250k to N2M enterprise grants with mentorship" },
  ],
  inclusion: ["40% women", "10% persons with disabilities", "60% under 30"],
  hubs: ["Lagos", "Abuja", "Kano", "Port Harcourt", "Enugu", "Ibadan"],
  tracks: [
    {
      name: "Skills",
      icon: "graduation",
      summary: "12-week free training in AI, Data, Cloud or FinTech.",
      forWho: "Beginners and learners building a foundation.",
      prepare:
        "Your chosen skill: AI, Data Analytics, Software Development, Digital Marketing, UI/UX, Cybersecurity or AgriTech.",
    },
    {
      name: "Jobs",
      icon: "briefcase",
      summary: "Internship or job placement with partner companies.",
      forWho: "Applicants who already have a skill, projects or clients.",
      prepare: "Your CV (PDF) and a LinkedIn or portfolio link.",
    },
    {
      name: "Capital",
      icon: "wallet",
      summary: "N250K to N2M for your business, with mentorship.",
      forWho: "Founders with a CAC-registered business or a clear idea.",
      prepare: "Your business name, CAC status and monthly revenue.",
    },
  ] satisfies { name: string; icon: IconName; summary: string; forWho: string; prepare: string }[],
  checklist: [
    "A 1-minute video: your name, where you are from, and why you should be picked",
    "One sentence on the problem you want to solve in Nigeria (150 characters)",
    "Why a CEO should hire or fund you, in 30 words",
    "Your WhatsApp number, email and state of residence",
  ],
};
