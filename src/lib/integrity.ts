import type { Dataset, TableKey } from "@/data/types";
const LINKS: Record<string, TableKey> = { organizationId: "organizations", institutionId: "institutions", industryId: "industries", employerId: "employers", occupationId: "occupations", targetOccupationId: "occupations", fromOccupationId: "occupations", toOccupationId: "occupations", skillId: "skills", relatedSkillId: "skills", parentSkillId: "skills", jobSignalId: "jobSignals", sourceId: "dataSources", programId: "programs", courseId: "courses", learningOutcomeId: "learningOutcomes", cohortId: "cohorts", graduateId: "graduates", assessmentId: "assessments" };
export const MINIMUMS: Partial<Record<TableKey, number>> = { institutions: 6, employers: 8, occupations: 12, skills: 35, employerRequirements: 60, programs: 24, learningOutcomes: 60, curriculumMappings: 100, graduates: 30, cohorts: 5, graduateOutcomes: 20, interventionPlans: 10, dataSources: 15 };
/** Referential and range checks over the whole dataset. */
export function checkDataset(ds: Dataset): { name: string; ok: boolean; detail: string }[] {
  const ids = Object.fromEntries(Object.entries(ds).map(([k, v]) => [k, new Set((v as { id: string }[]).map((x) => x.id))])); let broken = 0; let links = 0; let dup = 0;
  for (const [k, list] of Object.entries(ds)) { if (ids[k].size !== list.length) dup++; for (const r of list) for (const [f, target] of Object.entries(LINKS)) { const v = (r as unknown as Record<string, unknown>)[f]; if (v === undefined || v === null) continue; links++; if (!ids[target].has(v as string)) broken++; } }
  const range = ds.employerRequirements.every((r) => r.requiredLevel >= 1 && r.requiredLevel <= 5) && ds.skillEvidence.every((e) => e.score >= 0 && e.score <= 100) && ds.curriculumMappings.every((m) => m.confidence >= 0 && m.confidence <= 1);
  const signalOwner = new Map(ds.jobSignals.map((j) => [j.id, j.employerId])); const owner = ds.employerRequirements.every((r) => signalOwner.get(r.jobSignalId) === r.employerId);
  const short = Object.entries(MINIMUMS).filter(([k, n]) => ds[k as TableKey].length < n!);
  return [
    { name: "Every link points to a real record", ok: !broken, detail: `${links} links checked, ${broken} broken` }, { name: "Record codes are unique", ok: !dup, detail: dup ? `${dup} tables have duplicates` : "No duplicates" },
    { name: "Levels, scores and confidence are in range", ok: range, detail: range ? "All values in range" : "Out-of-range value found" }, { name: "Requirements match the employer that posted them", ok: owner, detail: owner ? "All requirements match" : "Mismatch found" },
    { name: "Dataset meets its minimum size", ok: !short.length, detail: short.length ? `Too few: ${short.map(([k]) => k).join(", ")}` : `${Object.values(ds).reduce((a, l) => a + l.length, 0)} records` },
  ];
}
