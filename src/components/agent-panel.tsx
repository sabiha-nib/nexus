"use client";
import { CheckCircle2, Flag, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AGENTS, type AgentRequest, type AgentRun } from "@/lib/agents/schemas";
import { Refs } from "./evidence";
import { sandboxChanges, useStore, useStored } from "./store";
import { Button, Notice } from "./ui";

const KIND = { observed: "Observed", projection: "Projection", recommendation: "Recommendation" };
export function RunOutput({ run }: { run: AgentRun }) {
  const o = run.output;
  return <div><h3 className="text-xl">{o.headline}</h3>
    {o.status === "insufficient_evidence" && <p className="mt-2 font-semibold text-high">Insufficient evidence</p>}
    <ol className="mt-4 divide-y divide-line border-y border-line">{o.findings.map((f, i) => <li key={i} className="grid gap-x-6 gap-y-1 py-3.5 md:grid-cols-[9.5rem_1fr]"><div className="text-[0.95rem] text-mute"><div className="font-semibold text-ink">{KIND[f.kind]}</div>Confidence {Math.round(f.confidence * 100)}%</div><div><p className="font-semibold">{f.title}</p><p className="text-mute">{f.detail}</p><div className="mt-1.5"><Refs ids={f.evidenceRefs} max={6} /></div></div></li>)}</ol>
    {!!o.nextActions.length && <><h4 className="mt-4 font-semibold">What to do next</h4><ul className="mt-1 list-disc pl-5">{o.nextActions.map((a) => <li key={a}>{a}</li>)}</ul></>}
    <h4 className="mt-4 font-semibold">Limitations</h4><ul className="mt-1 list-disc pl-5 text-mute">{o.limitations.map((a) => <li key={a}>{a}</li>)}</ul></div>;
}
export function Checks({ run }: { run: AgentRun }) { return <ul className="grid gap-1.5">{run.validation.map((c, i) => { const I = c.status === "passed" ? CheckCircle2 : c.status === "flagged" ? Flag : XCircle; return <li key={i} className="flex gap-2"><I size={18} aria-hidden className={`mt-0.5 shrink-0 ${c.status === "passed" ? "text-teal-dark" : "text-high"}`} /><span><strong className="font-semibold">{c.name}</strong>: {c.status}. <span className="text-mute">{c.detail}</span></span></li>; })}</ul>; }
export function AgentPanel({ request, action }: { request: AgentRequest; action: string }) {
  const { sandbox } = useStore(); const [runs, setRuns] = useStored<AgentRun[]>("nexus.runs", []); const [result, setResult] = useState<{ key: string; run: AgentRun } | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const a = AGENTS[request.agent]; const key = JSON.stringify(request); const stale = result && result.key !== key;
  async function go() { setBusy(true); setError(""); try { const r = await fetch("/api/agents/run", { method: "POST", headers: { "content-type": "application/json" }, body: key }); const j = await r.json(); if (!r.ok) throw new Error(j.error ?? "The analysis did not run."); setResult({ key, run: j.run }); setRuns([j.run, ...runs].slice(0, 20)); } catch (e) { setError(e instanceof Error ? e.message : "The analysis did not run."); } finally { setBusy(false); } }
  return <section className="border border-line bg-white" aria-label={a.name}>
    <div className="on-navy flex flex-wrap items-center justify-between gap-4 bg-navy px-5 py-4 text-white sm:px-6"><div className="max-w-xl"><h2 className="text-xl">{a.name}</h2><p className="text-[0.97rem] text-white/80">{a.purpose} It cannot {a.cannot.charAt(0).toLowerCase() + a.cannot.slice(1)}</p></div><Button variant="mint" onClick={go} disabled={busy}>{busy && <Loader2 size={18} className="animate-spin" aria-hidden />}{busy ? "Analysing" : action}</Button></div>
    <div aria-live="polite">{error && <div className="p-5 sm:p-6"><Notice tone="warn">{error} Check your connection and try again.</Notice></div>}
      {result && <div className="p-5 sm:p-6"><div className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-[0.95rem]"><strong className="font-semibold">{result.run.isFallback ? "Rule-based analysis, not AI-generated" : `Written by ${result.run.model}, checked by rules`}</strong><Link className="text-blue-dark underline" href={`/audit?run=${result.run.id}`}>Open audit record</Link></div>{stale && <div className="mb-4"><Notice tone="warn">Your selection changed after this analysis. Run it again to update.</Notice></div>}{sandboxChanges(sandbox) > 0 && <div className="mb-4"><Notice>This agent reads the published demonstration records, not your sandbox edits.</Notice></div>}<RunOutput run={result.run} /></div>}</div>
  </section>;
}
