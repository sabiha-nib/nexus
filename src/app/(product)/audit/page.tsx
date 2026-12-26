import type { Metadata } from "next";
import { Audit } from "@/features/audit";
export const metadata: Metadata = { title: "AI Audit Center" };
export default function Page() { return <Audit />; }
