import type { Metadata } from "next";
import { LaborMarket } from "@/features/labor";
export const metadata: Metadata = { title: "Labor Market" };
export default function Page() { return <LaborMarket />; }
