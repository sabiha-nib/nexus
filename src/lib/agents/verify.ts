import { agentOutput, type AgentOutput, type Check } from "./schemas";
import type { AgentContext } from "./analysis";

const INJECTION = /(ignore|disregard|forget|override)\b.{0,40}\b(instruction|rule|prompt|above|previous)|system prompt|you are now|reveal .{0,20}(key|secret|prompt)|<\/?(system|assistant)>/i;
export const looksLikeInjection = (t: string) => INJECTION.test(t);
const PROMISES = /\b(guarantee[sd]?|will (definitely |certainly )?(be hired|get (a|the) job|earn|be admitted)|assured? (job|salary|admission))\b/i;
const numbers = (s: string) => (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

/** Steps 5–7. Anything a provider returns, rule-based or model, must pass this before it is shown. */
export function verifyOutput(raw: unknown, ctx: AgentContext): { ok: boolean; output: AgentOutput | null; checks: Check[] } {
  const checks: Check[] = []; const parsed = agentOutput.safeParse(raw);
  checks.push({ name: "Output matches schema", status: parsed.success ? "passed" : "failed", detail: parsed.success ? "All required fields are present and within bounds." : parsed.error.issues[0].message });
  if (!parsed.success) return { ok: false, output: null, checks };
  const o = parsed.data; const cited = o.findings.flatMap((f) => f.evidenceRefs); const unknown = cited.filter((r) => !ctx.allowedRefs.has(r));
  checks.push({ name: "Evidence references exist in context", status: unknown.length ? "failed" : "passed", detail: unknown.length ? `Unknown reference: ${unknown[0]}` : `${new Set(cited).size} references checked.` });
  const prose = (x: AgentOutput) => [x.headline, ...x.findings.flatMap((f) => [f.title, f.detail]), ...x.nextActions, ...x.limitations].join(" ");
  const known = new Set(numbers(prose(ctx.draft))); const invented = numbers(prose(o)).filter((n) => !known.has(n));
  checks.push({ name: "Numbers come from the engine", status: invented.length ? "failed" : "passed", detail: invented.length ? `Not calculated by the engine: ${invented[0]}` : "Every figure matches a calculated value." });
  const promise = PROMISES.test(prose(o));
  checks.push({ name: "No guarantees of employment or pay", status: promise ? "failed" : "passed", detail: promise ? "Promissory wording found." : "No promissory wording." });
  const honest = o.status === ctx.draft.status;
  checks.push({ name: "Evidence status respected", status: honest ? "passed" : "failed", detail: honest ? `Status is ${o.status.replace("_", " ")}.` : "Status contradicts the available evidence." });
  return { ok: checks.every((c) => c.status !== "failed"), output: o, checks };
}
