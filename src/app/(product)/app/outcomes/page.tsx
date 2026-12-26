import type { Metadata } from "next";
import { Outcomes } from "@/features/outcomes";
export const metadata: Metadata = { title: "Graduate Outcomes" };
export default function Page() { return <Outcomes />; }
