import type { Metadata } from "next";
import { Employers } from "@/features/employers";
export const metadata: Metadata = { title: "Employer Requirements" };
export default function Page() { return <Employers />; }
