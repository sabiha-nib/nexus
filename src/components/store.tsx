"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Dataset, EmployerRequirement } from "@/data/types";
import type { DataMode } from "@/lib/db/repository";
import { MESSAGES, type Locale, type MessageKey } from "@/lib/i18n";

/* Browser-local state. Demonstration edits never leave this device. */
const listeners = new Set<() => void>(); const parsed = new Map<string, { raw: string | null; value: unknown }>();
const memory = new Map<string, string>();
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return memory.get(k) ?? null; } };
export function useStored<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [fallback] = useState(initial);
  const get = useCallback((): T => { const raw = read(key); const hit = parsed.get(key); if (hit && hit.raw === raw) return raw === null ? fallback : (hit.value as T); let value: unknown = fallback; if (raw !== null) try { value = JSON.parse(raw); } catch { /* unreadable: start again */ } parsed.set(key, { raw, value }); return value as T; }, [key, fallback]);
  const value = useSyncExternalStore((cb) => { listeners.add(cb); window.addEventListener("storage", cb); return () => { listeners.delete(cb); window.removeEventListener("storage", cb); }; }, get, () => fallback);
  const set = useCallback((next: T | ((prev: T) => T)) => { const v = typeof next === "function" ? (next as (p: T) => T)(get()) : next; const raw = JSON.stringify(v); try { localStorage.setItem(key, raw); } catch { memory.set(key, raw); } listeners.forEach((l) => l()); }, [key, get]);
  return [value, set];
}

export interface SandboxEvent { id: string; at: string; action: string; record: string }
export interface Sandbox { added: EmployerRequirement[]; removed: string[]; mappings: Record<string, { taughtLevel: number; status: "supported" | "unsupported" }>; events: SandboxEvent[] }
const EMPTY: Sandbox = { added: [], removed: [], mappings: {}, events: [] };
export const sandboxChanges = (s: Sandbox) => s.added.length + s.removed.length + Object.keys(s.mappings).length;

export function applySandbox(ds: Dataset, s: Sandbox): Dataset {
  if (!sandboxChanges(s)) return ds;
  return { ...ds, employerRequirements: [...ds.employerRequirements.filter((r) => !s.removed.includes(r.id)), ...s.added], curriculumMappings: ds.curriculumMappings.map((m) => (s.mappings[m.id] ? { ...m, ...s.mappings[m.id], confidence: s.mappings[m.id].status === "supported" ? Math.max(m.confidence, 0.7) : m.confidence } : m)) };
}

interface Ctx { ds: Dataset; base: Dataset; mode: DataMode; sandbox: Sandbox; setSandbox: (n: Sandbox | ((p: Sandbox) => Sandbox)) => void; openRef: (id: string) => void; ref_: string | null; closeRef: () => void; locale: Locale; setLocale: (l: Locale) => void; t: (k: MessageKey) => string }
const Context = createContext<Ctx | null>(null);
export function StoreProvider({ base, mode, children }: { base: Dataset; mode: DataMode; children: React.ReactNode }) {
  const [sandbox, setSandbox] = useStored<Sandbox>("nexus.sandbox", EMPTY); const [locale, setLocale] = useStored<Locale>("nexus.locale", "en"); const [ref_, setRef] = useState<string | null>(null);
  const ds = useMemo(() => applySandbox(base, sandbox), [base, sandbox]);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const value = useMemo<Ctx>(() => ({ ds, base, mode, sandbox, setSandbox, openRef: setRef, ref_, closeRef: () => setRef(null), locale, setLocale, t: (k) => MESSAGES[locale][k] }), [ds, base, mode, sandbox, setSandbox, ref_, locale, setLocale]);
  return <Context value={value}>{children}</Context>;
}
export function useStore() { const c = useContext(Context); if (!c) throw new Error("useStore needs StoreProvider"); return c; }
export function useNames() {
  const { ds } = useStore();
  return useMemo(() => { const m = new Map<string, string>(); for (const s of ds.skills) m.set(s.id, s.name); for (const o of ds.occupations) m.set(o.id, o.title); for (const l of [ds.employers, ds.institutions, ds.industries, ds.programs, ds.cohorts, ds.dataSources, ds.organizations]) for (const x of l) m.set(x.id, x.name); return (id: string) => m.get(id) ?? id; }, [ds]);
}
