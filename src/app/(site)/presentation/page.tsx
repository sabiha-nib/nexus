import type { Metadata } from "next";
import { Deck } from "@/features/deck";
import { loadDataset } from "@/lib/db/repository";
import { buildGenome, occupationDemand } from "@/lib/engine";
export const metadata: Metadata = { title: "Presentation" };
export default async function Page() { const { data: ds } = await loadDataset(); const g = buildGenome(ds, "occ-cyber", "prg-17"); const m = occupationDemand(ds, {}); return <main id="main"><Deck stats={{ alignment: g.alignmentIndex, coverage: g.coverage, programs: ds.programs.length, employers: ds.employers.length, requirements: ds.employerRequirements.length, repeats: m.duplicates }} rows={g.rows.map((r) => ({ id: r.skillId, name: ds.skills.find((s) => s.id === r.skillId)!.name, required: r.required, taught: r.taught, demonstrated: r.demonstrated, severity: r.severity, emerging: r.emerging }))} /></main>; }
