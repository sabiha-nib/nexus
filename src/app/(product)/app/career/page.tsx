import type { Metadata } from "next";
import { Career } from "@/features/career";
export const metadata: Metadata = { title: "Career Navigator" };
export default function Page() { return <Career />; }
