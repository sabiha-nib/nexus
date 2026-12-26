import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SEED } from "@/data/seed";
import { TABLES, type Dataset } from "@/data/types";
import type { AgentRun } from "@/lib/agents/schemas";
import { fromRows } from "./convert";

export type DataMode = "supabase" | "bundled";
const env = () => { const url = process.env.SUPABASE_URL; const key = process.env.SUPABASE_PUBLISHABLE_KEY; return url && key ? { url, key } : null; };
export const supabase = (accessToken?: string) => { const e = env(); return e ? createClient(e.url, e.key, { auth: { persistSession: false, autoRefreshToken: false }, ...(accessToken ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } } : {}) }) : null; };

let cache: { at: number; data: Dataset; mode: DataMode } | null = null;
const TTL = 5 * 60_000;

/** Reads demonstration tenants through RLS with the publishable key. Falls back to the identical bundled dataset. */
export async function loadDataset(): Promise<{ data: Dataset; mode: DataMode }> {
  if (cache && Date.now() - cache.at < TTL) return cache;
  const db = supabase();
  if (db) try {
    const results = await Promise.all(TABLES.map(async ([, t]) => { const { data, error } = await db.from(t).select("*").limit(1000).abortSignal(AbortSignal.timeout(8000)); if (error) throw new Error(`${t}: ${error.message}`); return [t, data] as const; }));
    const tables = Object.fromEntries(results); if (tables.skills.length && tables.employer_requirements.length) { cache = { at: Date.now(), data: fromRows(tables), mode: "supabase" }; return cache; }
  } catch (e) { console.error("Supabase read failed; using bundled dataset.", e instanceof Error ? e.message : ""); }
  cache = { at: Date.now() - TTL + 30_000, data: SEED, mode: "bundled" }; return cache;
}

const memory: AgentRun[] = [];
export async function saveRun(run: AgentRun): Promise<boolean> {
  memory.unshift(run); memory.length = Math.min(memory.length, 50);
  const db = supabase(); const token = process.env.NEXUS_AUDIT_TOKEN; if (!db || !token) return false;
  const { error } = await db.rpc("record_demo_run", { token, payload: { ...run, persisted: true } }).abortSignal(AbortSignal.timeout(6000));
  if (error) console.error("Audit write failed:", error.message);
  return !error;
}
export async function listRuns(): Promise<{ runs: AgentRun[]; mode: DataMode }> {
  const db = supabase();
  if (db) { const { data, error } = await db.from("ai_evaluations").select("run").order("created_at", { ascending: false }).limit(40).abortSignal(AbortSignal.timeout(6000)); if (!error) return { runs: data.map((d) => d.run as AgentRun), mode: "supabase" }; }
  return { runs: memory.slice(0, 40), mode: "bundled" };
}
