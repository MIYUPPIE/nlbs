/** A small real PDF, as the deck picker stores it ({name, type, size, data} with base64 data). */
const DECK_BYTES = Buffer.from("%PDF-1.4\n%pitch deck\n%%EOF\n");
export const validDeck = {
  name: "farmlink-deck.pdf",
  type: "application/pdf",
  size: DECK_BYTES.length,
  data: DECK_BYTES.toString("base64"),
};

/** A small real PDF, as the CAC certificate picker stores it. */
const CAC_BYTES = Buffer.from("%PDF-1.4\n%cac certificate\n%%EOF\n");
export const validCacCertificate = {
  name: "farmlink-cac.pdf",
  type: "application/pdf",
  size: CAC_BYTES.length,
  data: CAC_BYTES.toString("base64"),
};

export const validRegistration = {
  fullName: "Ada Obi",
  email: "ada@example.com",
  phone: "+234 801 234 5678",
  organisation: "Example Ltd",
  jobTitle: "Managing Director",
  sector: "Technology & Telecommunications",
  country: "Nigeria",
  delegateType: "Business",
  tier: "business",
  acceptTerms: "yes",
  website: "",
};

export const validEnquiry = {
  fullName: "Ada Obi",
  email: "ada@example.com",
  organisation: "Example Ltd",
  topic: "Exhibition",
  message: "We would like to exhibit our platform at the summit.",
  website: "",
};

/** A valid Pitch Arena application, as the form holds it (strings; checkboxes "yes"). */
export const validPitch = {
  founderNames: "Amara Okafor, Tobi Adeyemi",
  email: "founders@farmlink.example",
  phone: "+234 803 000 1111",
  whatsapp: "+234 803 000 1111",
  startupName: "FarmLink",
  cacStatus: "Registered with CAC",
  cacNumber: "RC1234567",
  cacCertificate: JSON.stringify(validCacCertificate),
  startupWebsite: "https://farmlink.example",
  startupAge: "1 to 2 years",
  sector: "Agritech / Food",
  licence: "",
  notForProfit: "yes",
  problem: "Smallholder farmers lose up to 40 percent of their harvest before reaching buyers.",
  solution: "A USSD and WhatsApp marketplace that books cold-chain pickup and pays within 24 hours.",
  targetMarket: "Smallholder farmers and urban food vendors in Lagos.",
  businessModel: "A 6 percent commission on every order, plus a monthly vendor fee.",
  productStage: "Live product or service with customers",
  validation: "Paying customers",
  traction: "1,200 farmers onboarded and 340 paying vendors, revenue up 18 percent a month.",
  teamSize: "9",
  team: "Amara (CEO), Tobi (CTO), operations and field staff.",
  fundingStage: "Seed",
  fundingBand: "₦10 million to ₦100 million",
  fundingRaised: "₦15,000,000 grant",
  fundingSought: "₦50,000,000 for equity",
  useOfFunds: "Cold-chain vans for two new states and engineering hires.",
  videoUrl: "https://youtu.be/example-pitch",
  deck: JSON.stringify(validDeck),
  deckProblem: "yes",
  deckSolution: "yes",
  deckTraction: "yes",
  deckTeam: "yes",
  deckInvestment: "yes",
  deckSlides: "yes",
  attendInPerson: "yes",
  exhibitionFee: "yes",
  accurate: "yes",
  acceptTerms: "yes",
  website: "",
};
