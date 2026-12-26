export type Locale = "en" | "bn";
/** Navigation and shell strings. Page bodies are English today; new strings are added here, not inline. */
export const MESSAGES = {
  en: { overview: "Overview", labor: "Labor Market", genome: "Skills Intelligence", employers: "Employers", curriculum: "Curriculum Studio", career: "Career Navigator", plan: "Learning Plan", outcomes: "Graduate Outcomes", simulator: "Strategy Simulator", reports: "Reports", admin: "Administration", audit: "Audit Center", menu: "Menu", synthetic: "Synthetic demonstration data", language: "বাংলা", understand: "Understand", act: "Act", govern: "Govern" },
  bn: { overview: "সারসংক্ষেপ", labor: "শ্রমবাজার", genome: "দক্ষতা বিশ্লেষণ", employers: "নিয়োগদাতা", curriculum: "পাঠ্যক্রম স্টুডিও", career: "ক্যারিয়ার নির্দেশনা", plan: "শিখন পরিকল্পনা", outcomes: "স্নাতকদের ফলাফল", simulator: "কৌশল সিমুলেটর", reports: "প্রতিবেদন", admin: "প্রশাসন", audit: "নিরীক্ষা কেন্দ্র", menu: "মেনু", synthetic: "কৃত্রিম প্রদর্শনী তথ্য", language: "English", understand: "বোঝা", act: "পদক্ষেপ", govern: "তত্ত্বাবধান" },
} as const satisfies Record<Locale, Record<string, string>>;
export type MessageKey = keyof (typeof MESSAGES)["en"];

export const MARKETS = [
  { country: "Bangladesh", status: "Configured", currency: "BDT", timezone: "Asia/Dhaka", languages: "English interface, Bangla navigation", work: "Bangladesh divisions as filters. Page bodies still need Bangla translation." },
  { country: "India", status: "Planned", currency: "INR", timezone: "Asia/Kolkata", languages: "English, Hindi, Bengali", work: "State-level geography, legal review of data protection law, in-country data residency." },
  { country: "Malaysia", status: "Planned", currency: "MYR", timezone: "Asia/Kuala_Lumpur", languages: "Malay, English", work: "Malay localisation, privacy review, regional hosting." },
  { country: "Singapore", status: "Planned", currency: "SGD", timezone: "Asia/Singapore", languages: "English", work: "Regulatory review, regional hosting, single-region geography." },
] as const;
