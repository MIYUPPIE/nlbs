import { LegalDocument } from "@/components/legal/LegalDocument";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Terms & Conditions",
  description:
    "NLBS 2027 Terms & Conditions for all summit activities: delegate registration, cancellation and refunds, sponsorship, the Talent Fund, the Startup Pitch Arena, exhibition, networking and data protection.",
  path: "/terms",
});

export default function TermsPage() {
  return <LegalDocument doc="terms" />;
}
