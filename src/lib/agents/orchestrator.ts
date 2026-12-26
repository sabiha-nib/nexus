import type { Dataset } from "@/data/types";
import { buildContext } from "./analysis";
import { configuredProvider, deterministicProvider, type NarrativeProvider } from "./providers";
import { AGENTS, agentRequest, type AgentRun, type Check } from "./schemas";
import { looksLikeInjection, verifyOutput } from "./verify";

export class InvalidAgentRequest extends Error {}

/** The nine-step harness. Step 9 (audit) is completed by the caller through `persist`. */
export async function runAgent(ds: Dataset, body: unknown, opts: { provider?: NarrativeProvider; persist?: (run: AgentRun) => Promise<boolean> } = {}): Promise<AgentRun> {
  const started = performance.now();
  const parsed = agentRequest.safeParse(body); // 1 validate
  if (!parsed.success) { const i = parsed.error.issues[0]; throw new InvalidAgentRequest(`${i.path.join(".") || "request"}: ${i.message}`); }
  const req = parsed.data; const ctx = buildContext(ds, req); // 2–3 retrieve and bound
  const checks: Check[] = [{ name: "Input matches schema", status: "passed", detail: "Unknown fields are rejected." }];
  const injected = looksLikeInjection(ctx.userText);
  checks.push({ name: "Free text screened for instructions", status: injected ? "flagged" : "passed", detail: injected ? "Instruction-like text was removed and not sent to a provider." : "Nothing suspicious found." });
  if (injected) ctx.userText = "";

  let provider = opts.provider ?? configuredProvider(); let fallbackReason: string | null = provider.id === "deterministic" ? "No model credentials are configured" : null; let result: ReturnType<typeof verifyOutput>;
  try {
    if (ctx.draft.status === "insufficient_evidence" && provider.id !== "deterministic") { provider = deterministicProvider; fallbackReason = "Not enough evidence to call a model"; }
    result = verifyOutput(await provider.generate(req.agent, ctx), ctx); // 4–7
    if (!result.ok && provider.id !== "deterministic") throw new Error(result.checks.find((c) => c.status === "failed")!.name);
  } catch (e) {
    checks.push({ name: "Model output rejected", status: "flagged", detail: e instanceof Error && !(e.name.includes("API")) ? e.message.slice(0, 160) : "The model provider returned an error." });
    provider = deterministicProvider; fallbackReason = "Model output was unavailable or failed verification"; result = verifyOutput(ctx.draft, ctx);
  }
  if (!result.ok || !result.output) throw new Error(`Rule-based output failed verification: ${result.checks.find((c) => c.status === "failed")?.detail}`);
  const run: AgentRun = {
    id: crypto.randomUUID(), agent: req.agent, agentName: AGENTS[req.agent].name, createdAt: new Date().toISOString(), durationMs: Math.round(performance.now() - started),
    provider: provider.id, model: provider.model, isFallback: provider.id === "deterministic", fallbackReason,
    contextSummary: { filters: ctx.filters, records: ctx.records, organizations: ctx.organizations }, validation: [...checks, ...result.checks], confidence: ctx.confidence, output: result.output, persisted: false,
  };
  if (opts.persist) run.persisted = await opts.persist(run).catch(() => false);
  return run;
}
