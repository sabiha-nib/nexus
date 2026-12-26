import type { Metadata } from "next";
import { Curriculum } from "@/features/curriculum";
export const metadata: Metadata = { title: "Curriculum Alignment Studio" };
export default function Page() { return <Curriculum />; }
