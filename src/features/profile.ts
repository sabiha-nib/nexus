"use client";
import { useStored } from "@/components/store";
import type { CareerInput } from "@/lib/agents/schemas";
export const DEMO_PROFILE: CareerInput = { education: "BSc in Computer Science, Padma Riverside University", goal: "I want to build software for clients from Rajshahi and move into data work later.", interests: ["building", "technology"], skills: [{ skillId: "sk-programming", level: 4, evidence: "demonstrated" }, { skillId: "sk-sql", level: 3, evidence: "demonstrated" }, { skillId: "sk-javascript", level: 2, evidence: "demonstrated" }, { skillId: "sk-git", level: 2, evidence: "self_reported" }, { skillId: "sk-problem-solving", level: 3, evidence: "demonstrated" }, { skillId: "sk-communication", level: 2, evidence: "self_reported" }] };
export const useProfile = () => useStored<CareerInput>("nexus.profile", DEMO_PROFILE);
export interface PlanState { occupationId: string; hours: number; created: string | null; done: Record<string, string> }
export const usePlan = () => useStored<PlanState>("nexus.plan", { occupationId: "occ-software", hours: 8, created: null, done: {} });
