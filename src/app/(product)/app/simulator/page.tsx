import type { Metadata } from "next";
import { Simulator } from "@/features/simulator";
export const metadata: Metadata = { title: "Workforce Strategy Simulator" };
export default function Page() { return <Simulator />; }
