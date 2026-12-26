import type { Metadata } from "next";
import { DemoUser } from "@/features/demo-user";
export const metadata: Metadata = { title: "Student demo" };
export default function Page() { return <DemoUser />; }
