import type { Metadata, Viewport } from "next";
import { Anek_Bangla } from "next/font/google";
import "./globals.css";
/** One family for both scripts, so the interface keeps its voice when it switches to Bangla. */
const anek = Anek_Bangla({ subsets: ["latin", "bengali"], axes: ["wdth"], variable: "--font-anek", display: "swap" });
export const metadata: Metadata = { title: { default: "NEXUS: Workforce Intelligence & Skills Alignment OS", template: "%s | NEXUS" }, description: "Turn education into economic opportunity. NEXUS compares what employers need, what programs teach and what graduates can show." };
export const viewport: Viewport = { themeColor: "#0b1a30" };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={anek.variable}><body><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>{children}</body></html>;
}
