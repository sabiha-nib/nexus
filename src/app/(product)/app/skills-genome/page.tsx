import type { Metadata } from "next";
import { GenomePage } from "@/features/genome";
export const metadata: Metadata = { title: "Skills Gap Genome" };
export default function Page() { return <GenomePage />; }
