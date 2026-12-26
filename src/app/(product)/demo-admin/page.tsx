import type { Metadata } from "next";
import { Admin } from "@/features/admin";
export const metadata: Metadata = { title: "Administrator demo" };
export default function Page() { return <Admin demo />; }
