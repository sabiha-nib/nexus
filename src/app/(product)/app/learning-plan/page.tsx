import type { Metadata } from "next";
import { LearningPlan } from "@/features/plan";
export const metadata: Metadata = { title: "Learning Plan" };
export default function Page() { return <LearningPlan />; }
