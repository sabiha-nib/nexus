import { z } from "zod";
import { DIVISIONS } from "@/data/types";

export const AGENT_IDS = ["laborpulse", "curriculum", "career", "workforce", "outcomes"] as const;
export type AgentId = (typeof AGENT_IDS)[number];

const ref = (prefix: string) => z.string().regex(new RegExp(`^${prefix}-[a-z0-9-]{1,40}$`));
const division = z.enum(DIVISIONS as [string, ...string[]]).optional();
const scope = z.strictObject({ occupationId: ref("occ").optional(), industryId: ref("ind").optional(), division });

/** strictObject: unknown keys, including any protected characteristic, are rejected rather than ignored. */
export const careerInput = z.strictObject({
  education: z.string().trim().max(120).default(""),
  goal: z.string().trim().max(400).default(""),
  interests: z.array(z.enum(["building", "technology", "numbers", "business", "protecting", "creating", "people", "hands-on", "environment"])).max(5),
  skills: z.array(z.strictObject({ skillId: ref("sk"), level: z.number().int().min(1).max(5), evidence: z.enum(["demonstrated", "self_reported"]) })).max(20),
});
export type CareerInput = z.infer<typeof careerInput>;

export const agentRequest = z.discriminatedUnion("agent", [
  z.strictObject({ agent: z.literal("laborpulse"), input: scope }),
  z.strictObject({ agent: z.literal("curriculum"), input: z.strictObject({ programId: ref("prg"), occupationId: ref("occ") }) }),
  z.strictObject({ agent: z.literal("career"), input: careerInput }),
  z.strictObject({ agent: z.literal("workforce"), input: scope }),
  z.strictObject({ agent: z.literal("outcomes"), input: z.strictObject({ cohortId: ref("coh") }) }),
]);
export type AgentRequest = z.infer<typeof agentRequest>;

export const finding = z.object({
  title: z.string().min(3).max(140), detail: z.string().min(3).max(600),
  kind: z.enum(["observed", "projection", "recommendation"]),
  evidenceRefs: z.array(z.string().max(48)).min(1).max(12), confidence: z.number().min(0).max(0.95),
});
export const agentOutput = z.object({
  status: z.enum(["ok", "insufficient_evidence"]), headline: z.string().min(3).max(240),
  findings: z.array(finding).max(8), nextActions: z.array(z.string().max(240)).max(6), limitations: z.array(z.string().max(300)).min(1).max(6),
}).superRefine((o, ctx) => { if (o.status === "ok" && !o.findings.length) ctx.addIssue({ code: "custom", message: "An ok result needs at least one finding" }); });
export type AgentOutput = z.infer<typeof agentOutput>;

export interface Check { name: string; status: "passed" | "failed" | "flagged"; detail: string }
export interface AgentRun {
  id: string; agent: AgentId; agentName: string; createdAt: string; durationMs: number;
  provider: "deterministic" | "anthropic"; model: string | null; isFallback: boolean; fallbackReason: string | null;
  contextSummary: { filters: string; records: Record<string, number>; organizations: string[] };
  validation: Check[]; confidence: number; output: AgentOutput; persisted: boolean;
}
export const AGENTS: Record<AgentId, { name: string; purpose: string; produces: string; cannot: string }> = {
  laborpulse: { name: "LaborPulse Analyst", purpose: "Reads employer requirements and labour-market signals.", produces: "Ranked competencies, emerging skills, occupational relevance and evidence references.", cannot: "Invent employer statements, change source evidence or approve requirements." },
  curriculum: { name: "Curriculum Intelligence Agent", purpose: "Compares learning outcomes with occupational requirements.", produces: "Coverage analysis, missing competencies and prioritised interventions.", cannot: "Present a proposal as existing curriculum or change a program." },
  career: { name: "Career Navigator", purpose: "Matches a learner's chosen interests and skills to occupations.", produces: "Suitable occupations, readiness, skill gaps and a route forward.", cannot: "Guarantee a job, salary, admission or hiring decision." },
  workforce: { name: "Workforce Strategist", purpose: "Looks across occupations, regions and programs.", produces: "Regional demand, shared shortages and scenario notes.", cannot: "Mix observed facts with projections, or set policy." },
  outcomes: { name: "Outcome Intelligence Agent", purpose: "Reviews graduate cohorts after completion.", produces: "Transitions, time to work, field relevance and missing data.", cannot: "Fill in outcomes that were not recorded." },
};
