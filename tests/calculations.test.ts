import { describe, expect, it } from "vitest";
import { SEED as ds } from "@/data/seed";
import * as E from "@/lib/engine";
import { checkDataset } from "@/lib/integrity";
import { fromRows, snake, uuidFor } from "@/lib/db/convert";
import { TABLES } from "@/data/types";
import { MESSAGES } from "@/lib/i18n";
import { csvCell } from "@/features/reports";

describe("Calculations", () => {
  it("Alignment Index matches a hand-worked weighted example", () => { expect(E.alignmentIndex([{ weight: 2, coverage: 1 }, { weight: 1, coverage: 0.5 }, { weight: 1, coverage: 0 }])).toBe(62.5); });
  it("Curriculum coverage counts supported weight only", () => { expect(E.curriculumCoverage([{ weight: 3, supported: true }, { weight: 1, supported: false }])).toBe(75); expect(E.curriculumCoverage([])).toBe(0); });
  it("Severity thresholds hold at every boundary", () => { expect([0, 24.9, 25, 49.9, 50, 74.9, 75, 100].map(E.severity)).toEqual(["low", "low", "moderate", "moderate", "high", "high", "critical", "critical"]); });
  it("Gap score never goes below zero and levels normalise to 0–100", () => { expect(E.gapScore(60, 80)).toBe(0); expect(E.gapScore(80, 30)).toBe(50); expect([1, 3, 5, 9].map(E.normalizeLevel)).toEqual([20, 60, 100, 100]); });
  it("Repeat postings from one employer do not raise demand", () => {
    const base = E.demandIndicators(ds, { occupationId: "occ-software" }); const extra = ds.employerRequirements.filter((r) => r.occupationId === "occ-software" && r.employerId === "emp-silkcity").map((r, i) => ({ ...r, id: `er-dup-${i}` }));
    const after = E.demandIndicators({ ...ds, employerRequirements: [...ds.employerRequirements, ...extra] }, { occupationId: "occ-software" });
    expect(after.map((d) => [d.skillId, d.index, d.mentions])).toEqual(base.map((d) => [d.skillId, d.index, d.mentions]));
  });
  it("Demand indicators stay between 0 and 100, and their weights total 1", () => { for (const d of E.demandIndicators(ds)) { expect(d.index).toBeGreaterThan(0); expect(d.index).toBeLessThanOrEqual(100); } expect(Object.values(E.DEMAND_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1); });
  it("A program without graduate evidence reports no gap, and coverage is not used instead", () => { const g = E.buildGenome(ds, "occ-software", "prg-15"); expect(g.coverage).toBeGreaterThan(80); expect(g.measured).toBe(0); expect(g.rows.every((r) => r.gap === null && r.severity === null && r.demonstrated === null)).toBe(true); });
  it("Unsupported and unmapped outcomes never count as coverage", () => { const g = E.buildGenome(ds, "occ-software", "prg-01"); const t = g.rows.find((r) => r.skillId === "sk-software-testing")!; expect(t.unsupportedClaim).toBe(true); expect(t.coverage).toBe(0); expect(g.unmappedOutcomes.length).toBeGreaterThan(0); });
  it("Self-reported evidence does not change demonstrated proficiency", () => { const before = E.demonstratedProficiency(ds, "prg-01", "sk-sql"); const boosted = { ...ds, skillEvidence: [...ds.skillEvidence, ...ds.graduates.filter((g) => g.programId === "prg-01").map((g) => ({ ...ds.skillEvidence[0], id: `x${g.id}`, graduateId: g.id, skillId: "sk-sql", evidenceType: "self_report" as const, score: 100 }))] }; expect(E.demonstratedProficiency(boosted, "prg-01", "sk-sql").score).toBe(before.score); });
  it("Confidence stays between 0 and 0.95", () => { expect(E.evidenceConfidence(0, 0, 0)).toBe(0); expect(E.evidenceConfidence(999, 999, 1)).toBe(0.95); });
  it("The same input always gives the same result", () => { expect(JSON.stringify(E.buildGenome(ds, "occ-cyber", "prg-17"))).toBe(JSON.stringify(E.buildGenome(ds, "occ-cyber", "prg-17"))); });
  it("Missing graduate outcomes are left out of averages", () => { const o = E.cohortOutcomes(ds, "coh-2"); expect(o.recorded + o.missing).toBe(6); expect(o.missing).toBe(2); expect(o.months.n).toBe(o.working); });
  it("Yearly revenue multiplies out to the stated totals", () => { for (const y of E.REVENUE_MODEL) expect(E.yearRevenue(y)).toBe(y.stated); });
  it("Unit economics follow the published formulas", () => { const u = E.unitEconomics({ acv: 5000, cac: 3000, retention: 0.9, inference: 150, cloud: 200, support: 650 }); expect(u).toMatchObject({ margin: 0.8, paybackMonths: 9, ltv: 40000, ltvToCac: 13.3 }); });
  it("The simulator equals the Genome when nothing is changed", () => { const s = E.simulate(ds, { occupationId: "occ-software", programId: "prg-01", demandChange: 0, emergingBoost: 0, graduatesPerYear: 20, taughtOverrides: {} }); expect(s.projectedAlignment).toBe(s.baselineAlignment); expect(s.projectedShortage).toBe(s.baselineShortage); });
  it("Raising a taught level raises projected alignment", () => { const s = E.simulate(ds, { occupationId: "occ-software", programId: "prg-01", demandChange: 0, emergingBoost: 0, graduatesPerYear: 20, taughtOverrides: { "sk-javascript": 4 } }); expect(s.projectedAlignment).toBeGreaterThan(s.baselineAlignment); });
  it("Learning plans put prerequisites first", () => { const p = E.learningPlan(ds, "occ-aiml", { interests: [], skills: [] }, 8).map((m) => m.skillId); expect(p.indexOf("sk-statistics")).toBeLessThan(p.indexOf("sk-machine-learning")); expect(p.indexOf("sk-machine-learning")).toBeLessThan(p.indexOf("sk-mlops")); });
});
describe("Data", () => {
  it("The dataset meets every minimum and has no broken links", () => { expect(checkDataset(ds).filter((c) => !c.ok)).toEqual([]); });
  it("Every employer phrase normalises to its recorded competency", () => { expect(ds.employerRequirements.filter((r) => E.normalizeSkillText(ds, r.originalText)?.skillId !== r.skillId)).toEqual([]); });
  it("Records survive the trip to database rows and back", () => {
    const tables = Object.fromEntries(TABLES.map(([k, t]) => [t, (ds[k] as unknown as Record<string, unknown>[]).map((r) => Object.fromEntries([["id", uuidFor(r.id as string)], ["ref", r.id], ...Object.entries(r).filter(([f]) => f !== "id").map(([f, v]) => [snake(f), f.endsWith("Id") && v ? uuidFor(v as string) : v])]))]));
    const back = fromRows(tables); expect(E.buildGenome(back, "occ-software", "prg-01")).toEqual(E.buildGenome(ds, "occ-software", "prg-01")); expect(checkDataset(back).every((c) => c.ok)).toBe(true);
  });
  it("Bangla and English interface strings cover the same keys", () => { expect(Object.keys(MESSAGES.bn).sort()).toEqual(Object.keys(MESSAGES.en).sort()); });
  it("CSV export defuses spreadsheet formulas", () => { expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`); expect(csvCell(-5)).toBe('"-5"'); });
});
