/**
 * NEXUS intelligence engine.
 * Pure, deterministic functions. No network, no clock, no randomness, no language model.
 * Every published number in the product comes from this file.
 */
import { AS_OF, type CurriculumMapping, type Dataset, type Division, type EmployerRequirement, type Occupation, type SkillEvidence } from "@/data/types";

export const METHOD_VERSION = "1.0";
export const MIN_MAPPING_CONFIDENCE = 0.6;
export const MIN_GRADUATES_FOR_DEMONSTRATED = 2;
export const RECENCY_HALF_LIFE_DAYS = 365;
export const DEMAND_WEIGHTS = { employers: 0.25, frequency: 0.2, recency: 0.15, diversity: 0.15, occupation: 0.15, geography: 0.1 } as const;

export type Severity = "critical" | "high" | "moderate" | "low";
export interface Scope { occupationId?: string; industryId?: string; division?: Division }

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const clamp = (x: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, x));
export const round1 = (x: number) => Math.round(x * 10) / 10;

/** Proficiency levels 1–5 → 0–100. */
export const normalizeLevel = (level: number) => clamp(level, 0, 5) * 20;
export const gapScore = (required: number, demonstrated: number) => Math.max(0, required - demonstrated);
export function severity(score: number): Severity {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "moderate";
  return "low";
}

/** Maps raw employer wording to a canonical competency. The caller keeps the original text. */
export function normalizeSkillText(ds: Dataset, text: string): { skillId: string; matched: string } | null {
  const hay = ` ${text.toLowerCase().replace(/[^a-z0-9/+.]+/g, " ")} `;
  let best: { skillId: string; matched: string } | null = null;
  for (const s of ds.skills) for (const term of [s.name, ...s.synonyms]) {
    const t = term.toLowerCase().replace(/[^a-z0-9/+.]+/g, " ").trim();
    if (hay.includes(` ${t} `) && (!best || t.length > best.matched.length)) best = { skillId: s.id, matched: t };
  }
  return best;
}

export const ageDays = (iso: string, asOf = AS_OF) => Math.max(0, (Date.parse(asOf) - Date.parse(iso)) / 864e5);
export const recencyFactor = (iso: string) => Math.pow(0.5, ageDays(iso) / RECENCY_HALF_LIFE_DAYS);

export function requirementsInScope(ds: Dataset, scope: Scope): EmployerRequirement[] {
  const industry = new Map(ds.employers.map((e) => [e.id, e.industryId]));
  const division = new Map(ds.jobSignals.map((j) => [j.id, j.division]));
  return ds.employerRequirements.filter((r) =>
    (!scope.occupationId || r.occupationId === scope.occupationId) &&
    (!scope.industryId || industry.get(r.employerId) === scope.industryId) &&
    (!scope.division || division.get(r.jobSignalId) === scope.division));
}

/** One employer asking for one skill in one occupation counts once, however often it re-posts. The latest record is kept. */
export function dedupeRequirements(reqs: EmployerRequirement[]): EmployerRequirement[] {
  const latest = new Map<string, EmployerRequirement>();
  for (const r of reqs) {
    const k = `${r.employerId}|${r.occupationId}|${r.skillId}`; const prev = latest.get(k);
    if (!prev || r.observedOn > prev.observedOn) latest.set(k, r);
  }
  return [...latest.values()];
}

export interface SkillDemand {
  skillId: string; index: number; components: Record<keyof typeof DEMAND_WEIGHTS, number>;
  employers: number; mentions: number; rawMentions: number; mandatoryShare: number; emergingShare: number;
  requiredProficiency: number; confidence: number; evidence: string[]; occupations: string[]; lastObserved: string;
}

/** Confidence stays within 0–0.95. Certainty is never claimed. */
export function evidenceConfidence(count: number, independentSources: number, recency: number): number {
  return Math.round(Math.min(0.95, 0.4 * Math.min(1, count / 4) + 0.35 * Math.min(1, independentSources / 3) + 0.25 * clamp(recency, 0, 1)) * 100) / 100;
}

export function demandIndicators(ds: Dataset, scope: Scope = {}): SkillDemand[] {
  const raw = requirementsInScope(ds, scope); const reqs = dedupeRequirements(raw);
  if (!reqs.length) return [];
  const industryOf = new Map(ds.employers.map((e) => [e.id, e.industryId]));
  const divisionOf = new Map(ds.jobSignals.map((j) => [j.id, j.division]));
  const totalEmployers = new Set(reqs.map((r) => r.employerId)).size;
  const totalIndustries = new Set(reqs.map((r) => industryOf.get(r.employerId))).size;
  const totalDivisions = new Set(reqs.map((r) => divisionOf.get(r.jobSignalId))).size;
  const totalOccupations = new Set(reqs.map((r) => r.occupationId)).size;
  const bySkill = Map.groupBy(reqs, (r) => r.skillId);
  const rawCount = Map.groupBy(raw, (r) => r.skillId);
  const maxMentions = Math.max(...[...bySkill.values()].map((v) => v.length));
  return [...bySkill].map(([skillId, rs]) => {
    const employers = new Set(rs.map((r) => r.employerId)).size;
    const occupations = [...new Set(rs.map((r) => r.occupationId))];
    const recency = mean(rs.map((r) => recencyFactor(r.observedOn)));
    const components = {
      employers: employers / totalEmployers,
      frequency: rs.length / maxMentions,
      recency,
      diversity: new Set(rs.map((r) => industryOf.get(r.employerId))).size / totalIndustries,
      occupation: occupations.length / totalOccupations,
      geography: new Set(rs.map((r) => divisionOf.get(r.jobSignalId))).size / totalDivisions,
    };
    const index = 100 * (Object.keys(DEMAND_WEIGHTS) as (keyof typeof DEMAND_WEIGHTS)[]).reduce((a, k) => a + DEMAND_WEIGHTS[k] * components[k], 0);
    return {
      skillId, index: round1(clamp(index)), components, employers, mentions: rs.length, rawMentions: rawCount.get(skillId)!.length,
      mandatoryShare: rs.filter((r) => r.necessity === "mandatory").length / rs.length,
      emergingShare: rs.filter((r) => r.isEmerging).length / rs.length,
      requiredProficiency: round1(mean(rs.map((r) => normalizeLevel(r.requiredLevel)))),
      confidence: evidenceConfidence(rs.length, employers, recency), evidence: rs.map((r) => r.id), occupations,
      lastObserved: rs.map((r) => r.observedOn).sort().at(-1)!,
    };
  }).sort((a, b) => b.index - a.index || a.skillId.localeCompare(b.skillId));
}

/** Demand × necessity. A skill every employer calls mandatory outweighs an occasional preference. */
export const competencyWeight = (d: Pick<SkillDemand, "index" | "mandatoryShare">) => (d.index / 100) * (0.5 + 0.5 * d.mandatoryShare);

export function mappingsForProgram(ds: Dataset, programId: string): CurriculumMapping[] {
  const courses = new Set(ds.courses.filter((c) => c.programId === programId).map((c) => c.id));
  const los = new Set(ds.learningOutcomes.filter((l) => courses.has(l.courseId)).map((l) => l.id));
  return ds.curriculumMappings.filter((m) => los.has(m.learningOutcomeId));
}
export const isSupported = (m: CurriculumMapping) => m.status === "supported" && m.confidence >= MIN_MAPPING_CONFIDENCE;

/** Verified evidence only. Self-reports are returned separately and never raise the score. */
export function demonstratedProficiency(ds: Dataset, programId: string, skillId: string) {
  const grads = new Set(ds.graduates.filter((g) => g.programId === programId).map((g) => g.id));
  const all = ds.skillEvidence.filter((e) => e.skillId === skillId && grads.has(e.graduateId));
  const verified = all.filter((e) => e.evidenceType !== "self_report");
  const people = new Set(verified.map((e) => e.graduateId)).size;
  return { score: people >= MIN_GRADUATES_FOR_DEMONSTRATED ? round1(mean(verified.map((e) => e.score))) : null, graduates: people, evidence: verified as SkillEvidence[], selfReports: all.length - verified.length };
}

export interface GenomeRow {
  skillId: string; demand: SkillDemand; weight: number; required: number;
  taught: number | null; coverage: number; supported: boolean; unsupportedClaim: boolean;
  demonstrated: number | null; demonstratedGraduates: number; selfReports: number;
  gap: number | null; severity: Severity | null; curriculumShortfall: number; emerging: boolean;
  requirementRefs: string[]; mappingRefs: string[]; evidenceRefs: string[]; evidenceCount: number; confidence: number; intervention: string;
}
export interface Genome { rows: GenomeRow[]; coverage: number; alignmentIndex: number; measured: number; unmappedOutcomes: string[]; asOf: string }

/** Coverage = supported competency weight ÷ required competency weight × 100. */
export function curriculumCoverage(rows: { weight: number; supported: boolean }[]) {
  const total = rows.reduce((a, r) => a + r.weight, 0);
  return total ? round1((rows.reduce((a, r) => a + (r.supported ? r.weight : 0), 0) / total) * 100) : 0;
}
/** Alignment Index = Σ(weight × skill coverage) ÷ Σ weight × 100, where skill coverage is 0–1. */
export function alignmentIndex(rows: { weight: number; coverage: number }[]) {
  const total = rows.reduce((a, r) => a + r.weight, 0);
  return total ? round1((rows.reduce((a, r) => a + r.weight * clamp(r.coverage, 0, 1), 0) / total) * 100) : 0;
}

function intervention(name: string, r: Pick<GenomeRow, "supported" | "unsupportedClaim" | "coverage" | "gap" | "demonstrated">): string {
  if (r.unsupportedClaim) return `Add an assessed activity for ${name}. It is named in the syllabus but not evidenced.`;
  if (!r.supported) return `Add a learning outcome and assessment for ${name}.`;
  if (r.coverage < 1) return `Deepen ${name} to the level employers ask for.`;
  if (r.demonstrated === null) return `Assess graduates in ${name}. It is taught, but results are not evidenced.`;
  if ((r.gap ?? 0) >= 25) return `${name} is taught at depth but not demonstrated. Review practice and assessment.`;
  return `Maintain ${name} and re-check next cycle.`;
}

export function buildGenome(ds: Dataset, occupationId: string, programId: string, division?: Division): Genome {
  const demand = demandIndicators(ds, { occupationId, division }); const maps = mappingsForProgram(ds, programId);
  const names = new Map(ds.skills.map((s) => [s.id, s.name]));
  const rows = demand.map((d): GenomeRow => {
    const mine = maps.filter((m) => m.skillId === d.skillId); const ok = mine.filter(isSupported);
    const taught = ok.length ? normalizeLevel(Math.max(...ok.map((m) => m.taughtLevel))) : null;
    const demo = demonstratedProficiency(ds, programId, d.skillId);
    const gap = demo.score === null ? null : round1(gapScore(d.requiredProficiency, demo.score));
    const coverage = taught === null ? 0 : Math.min(1, taught / d.requiredProficiency);
    const evidenceCount = d.evidence.length + ok.length + demo.evidence.length;
    const base = { supported: ok.length > 0, unsupportedClaim: !ok.length && mine.length > 0, coverage, gap, demonstrated: demo.score };
    return {
      ...base, skillId: d.skillId, demand: d, weight: competencyWeight(d), required: d.requiredProficiency, taught,
      demonstratedGraduates: demo.graduates, selfReports: demo.selfReports, severity: gap === null ? null : severity(gap),
      curriculumShortfall: round1(Math.max(0, d.requiredProficiency - (taught ?? 0))), emerging: d.emergingShare > 0,
      requirementRefs: d.evidence, mappingRefs: ok.map((m) => m.id), evidenceRefs: demo.evidence.map((e) => e.id), evidenceCount,
      confidence: Math.round(mean([d.confidence, ...(ok.length ? [mean(ok.map((m) => m.confidence))] : []), ...(demo.score !== null ? [Math.min(0.95, demo.graduates / 8 + 0.2)] : [])]) * 100) / 100,
      intervention: intervention(names.get(d.skillId) ?? d.skillId, base),
    };
  });
  const courses = new Set(ds.courses.filter((c) => c.programId === programId).map((c) => c.id)); const mapped = new Set(maps.map((m) => m.learningOutcomeId));
  return { rows, coverage: curriculumCoverage(rows), alignmentIndex: alignmentIndex(rows), measured: rows.filter((r) => r.gap !== null).length, unmappedOutcomes: ds.learningOutcomes.filter((l) => courses.has(l.courseId) && !mapped.has(l.id)).map((l) => l.id), asOf: AS_OF };
}

/** Missing or shallow competencies, by weighted shortfall. */
export const prioritizedShortfalls = (g: Genome) => g.rows.filter((r) => r.curriculumShortfall > 0).sort((a, b) => b.weight * b.curriculumShortfall - a.weight * a.curriculumShortfall || a.skillId.localeCompare(b.skillId));

/* ── Labour market ─────────────────────────────────────────────── */
export function occupationDemand(ds: Dataset, scope: Scope) {
  const industry = new Map(ds.employers.map((e) => [e.id, e.industryId]));
  const signals = ds.jobSignals.filter((j) => (!scope.occupationId || j.occupationId === scope.occupationId) && (!scope.industryId || industry.get(j.employerId) === scope.industryId) && (!scope.division || j.division === scope.division));
  // Re-posts of the same role in the same division are one vacancy signal: keep the newest.
  const latest = new Map<string, (typeof signals)[number]>();
  for (const s of signals) { const k = `${s.employerId}|${s.occupationId}|${s.division}`; const p = latest.get(k); if (!p || s.observedOn > p.observedOn) latest.set(k, s); }
  const unique = [...latest.values()];
  const occupations = ds.occupations.map((o) => { const mine = unique.filter((s) => s.occupationId === o.id); return { occupationId: o.id, title: o.title, vacancies: mine.reduce((a, s) => a + s.vacancies, 0), employers: new Set(mine.map((s) => s.employerId)).size, signals: mine.map((s) => s.id) }; }).filter((o) => o.vacancies > 0).sort((a, b) => b.vacancies - a.vacancies);
  const industries = ds.industries.map((i) => ({ industryId: i.id, name: i.name, vacancies: unique.filter((s) => industry.get(s.employerId) === i.id).reduce((a, s) => a + s.vacancies, 0) })).filter((i) => i.vacancies > 0).sort((a, b) => b.vacancies - a.vacancies);
  const quarter = (iso: string) => `${iso.slice(0, 4)} Q${Math.ceil(Number(iso.slice(5, 7)) / 3)}`;
  const quarters = ["2025 Q2", "2025 Q3", "2025 Q4", "2026 Q1", "2026 Q2", "2026 Q3", "2026 Q4"];
  const trend = quarters.map((q) => ({ quarter: q, vacancies: signals.filter((s) => quarter(s.observedOn) === q).reduce((a, s) => a + s.vacancies, 0), signals: signals.filter((s) => quarter(s.observedOn) === q).length }));
  return { signals, unique, duplicates: signals.length - unique.length, vacancies: unique.reduce((a, s) => a + s.vacancies, 0), employers: new Set(unique.map((s) => s.employerId)).size, occupations, industries, trend };
}

/* ── Career navigation ─────────────────────────────────────────── */
export interface ProfileSkill { skillId: string; level: number; evidence: "demonstrated" | "self_reported" }
export interface CareerProfile { interests: string[]; skills: ProfileSkill[] }
export interface CareerMatch { occupation: Occupation; fit: number; readiness: number; verifiedReadiness: number; interestMatch: number; matched: string[]; gaps: { skillId: string; current: number; required: number; gap: number; mandatory: boolean; weight: number; refs: string[] }[]; refs: string[]; confidence: number }

export function careerMatches(ds: Dataset, profile: CareerProfile): CareerMatch[] {
  const have = new Map(profile.skills.map((s) => [s.skillId, s]));
  return ds.occupations.map((occupation) => {
    const demand = demandIndicators(ds, { occupationId: occupation.id });
    const parts = demand.map((d) => { const s = have.get(d.skillId); return { d, weight: competencyWeight(d), current: s ? normalizeLevel(s.level) : 0, verified: s?.evidence === "demonstrated" }; });
    const readiness = alignmentIndex(parts.map((p) => ({ weight: p.weight, coverage: p.current / p.d.requiredProficiency })));
    const verifiedReadiness = alignmentIndex(parts.map((p) => ({ weight: p.weight, coverage: p.verified ? p.current / p.d.requiredProficiency : 0 })));
    const interestMatch = profile.interests.length ? (occupation.interests.filter((i) => profile.interests.includes(i)).length / Math.min(profile.interests.length, occupation.interests.length)) * 100 : 0;
    return {
      occupation, readiness, verifiedReadiness, interestMatch: round1(clamp(interestMatch)), fit: round1(0.75 * readiness + 0.25 * clamp(interestMatch)),
      matched: parts.filter((p) => p.current >= p.d.requiredProficiency).map((p) => p.d.skillId),
      gaps: parts.filter((p) => p.current < p.d.requiredProficiency).map((p) => ({ skillId: p.d.skillId, current: p.current, required: p.d.requiredProficiency, gap: round1(gapScore(p.d.requiredProficiency, p.current)), mandatory: p.d.mandatoryShare >= 0.5, weight: p.weight, refs: p.d.evidence })).sort((a, b) => b.weight * b.gap - a.weight * a.gap),
      refs: demand.flatMap((d) => d.evidence), confidence: Math.round(mean(demand.map((d) => d.confidence)) * 100) / 100,
    };
  }).sort((a, b) => b.fit - a.fit || a.occupation.id.localeCompare(b.occupation.id));
}

export interface Milestone { id: string; skillId: string; fromLevel: number; toLevel: number; hours: number; startWeek: number; endWeek: number; project: string; criterion: string; reason: string; mandatory: boolean }
/** Gaps ordered by weighted size, with prerequisites pulled ahead, scheduled at the learner's weekly hours. */
export function learningPlan(ds: Dataset, occupationId: string, profile: CareerProfile, hoursPerWeek: number): Milestone[] {
  const match = careerMatches(ds, profile).find((m) => m.occupation.id === occupationId); if (!match) return [];
  const pending = new Map(match.gaps.map((g) => [g.skillId, g])); const ordered: CareerMatch["gaps"] = [];
  const visit = (id: string) => { const g = pending.get(id); if (!g) return; pending.delete(id); for (const r of ds.skillRelationships) if (r.relation === "prerequisite" && r.relatedSkillId === id) visit(r.skillId); ordered.push(g); };
  for (const g of match.gaps) visit(g.skillId);
  let hoursSoFar = 0;
  return ordered.map((g, i) => {
    const rec = ds.learningRecommendations.find((l) => l.skillId === g.skillId)!; const from = Math.round(g.current / 20); const to = Math.max(from + 1, Math.ceil(g.required / 20 - 0.25));
    const hours = (to - from) * rec.hoursPerLevel; const startWeek = Math.floor(hoursSoFar / hoursPerWeek) + 1; hoursSoFar += hours;
    return { id: `${occupationId}:${g.skillId}`, skillId: g.skillId, fromLevel: from, toLevel: to, hours, startWeek, endWeek: Math.max(startWeek, Math.ceil(hoursSoFar / hoursPerWeek)), project: rec.projectBrief, criterion: rec.assessmentCriteria, mandatory: g.mandatory, reason: `${i === 0 ? "Largest weighted gap to close first." : g.mandatory ? "Employers call this mandatory." : "Preferred by employers."}` };
  });
}

/* ── Graduate outcomes ─────────────────────────────────────────── */
export function cohortOutcomes(ds: Dataset, cohortId: string) {
  const grads = ds.graduates.filter((g) => g.cohortId === cohortId); const ids = new Set(grads.map((g) => g.id));
  const outcomes = ds.graduateOutcomes.filter((o) => ids.has(o.graduateId));
  const present = (k: "monthsToEmployment" | "fieldRelevance" | "skillUtilization" | "employerSatisfaction") => { const v = outcomes.map((o) => o[k]).filter((x): x is number => x !== null); return { value: v.length ? round1(mean(v)) : null, n: v.length }; };
  const working = outcomes.filter((o) => o.status === "employed" || o.status === "self_employed").length;
  return { cohortId, graduates: grads.length, recorded: outcomes.length, missing: grads.length - outcomes.length, working, workingRate: outcomes.length ? round1((working / outcomes.length) * 100) : null, statuses: (["employed", "self_employed", "further_study", "seeking"] as const).map((s) => ({ status: s, count: outcomes.filter((o) => o.status === s).length })), months: present("monthsToEmployment"), relevance: present("fieldRelevance"), utilization: present("skillUtilization"), satisfaction: present("employerSatisfaction"), refs: outcomes.map((o) => o.id), confidence: evidenceConfidence(outcomes.length, outcomes.length ? 1 : 0, 1) };
}
export function cohortSkillMeans(ds: Dataset, cohortId: string) {
  const ids = new Set(ds.graduates.filter((g) => g.cohortId === cohortId).map((g) => g.id));
  const by = Map.groupBy(ds.skillEvidence.filter((e) => ids.has(e.graduateId) && e.evidenceType !== "self_report"), (e) => e.skillId);
  return [...by].map(([skillId, ev]) => ({ skillId, score: round1(mean(ev.map((e) => e.score))), n: ev.length, refs: ev.map((e) => e.id) }));
}

/* ── Scenario simulator (projections, not observations) ─────────── */
export interface ScenarioInput { occupationId: string; programId: string; demandChange: number; emergingBoost: number; graduatesPerYear: number; taughtOverrides: Record<string, number> }
export function simulate(ds: Dataset, input: ScenarioInput) {
  const base = buildGenome(ds, input.occupationId, input.programId);
  const rows = base.rows.map((r) => {
    const level = input.taughtOverrides[r.skillId]; const taught = level === undefined ? r.taught : level === 0 ? null : normalizeLevel(level);
    return { skillId: r.skillId, required: r.required, taught, weight: r.weight * (r.emerging ? 1 + input.emergingBoost / 100 : 1), coverage: taught === null ? 0 : Math.min(1, taught / r.required), baselineCoverage: r.coverage };
  });
  const projectedAlignment = alignmentIndex(rows); const vacancies = occupationDemand(ds, { occupationId: input.occupationId }).vacancies;
  const projectedVacancies = round1(vacancies * (1 + input.demandChange / 100));
  const supply = (a: number) => round1(input.graduatesPerYear * (a / 100));
  const interventions = rows.filter((r) => r.coverage < 1).map((r) => {
    const improved = alignmentIndex(rows.map((x) => (x.skillId === r.skillId ? { ...x, coverage: 1 } : x)));
    const effortWeeks = Math.max(2, Math.ceil((r.required - (r.taught ?? 0)) / 20) * 3); const gain = round1(improved - projectedAlignment);
    return { skillId: r.skillId, gain, effortWeeks, gainPerWeek: Math.round((gain / effortWeeks) * 100) / 100 };
  }).sort((a, b) => b.gain - a.gain);
  return { baselineAlignment: base.alignmentIndex, baselineCoverage: base.coverage, projectedAlignment, rows, vacancies, projectedVacancies, baselineSupply: supply(base.alignmentIndex), projectedSupply: supply(projectedAlignment), baselineShortage: round1(Math.max(0, vacancies - supply(base.alignmentIndex))), projectedShortage: round1(Math.max(0, projectedVacancies - supply(projectedAlignment))), interventions };
}

/* ── Revenue projection arithmetic ─────────────────────────────── */
export const REVENUE_MODEL = [
  { year: 1, institutions: [100, 4000], employers: [100, 1000], enterprise: [0, 0], stated: 0.5e6 },
  { year: 2, institutions: [1000, 5000], employers: [1000, 2000], enterprise: [0, 0], stated: 7e6 },
  { year: 3, institutions: [4000, 5000], employers: [3000, 5000], enterprise: [0, 0], stated: 35e6 },
  { year: 4, institutions: [7000, 5000], employers: [5000, 5000], enterprise: [0, 0], stated: 60e6 },
  { year: 5, institutions: [10000, 5000], employers: [8000, 5000], enterprise: [2000, 5000], stated: 100e6 },
] as const;
export const yearRevenue = (y: (typeof REVENUE_MODEL)[number]) => y.institutions[0] * y.institutions[1] + y.employers[0] * y.employers[1] + y.enterprise[0] * y.enterprise[1];
/** Illustrative unit economics. CAC payback = CAC ÷ (ACV × gross margin ÷ 12). LTV = ACV × margin × 1/(1 − retention). */
export function unitEconomics(a: { acv: number; cac: number; retention: number; inference: number; cloud: number; support: number }) {
  const cost = a.inference + a.cloud + a.support; const margin = (a.acv - cost) / a.acv; const life = 1 / (1 - a.retention);
  return { cost, margin, paybackMonths: round1(a.cac / ((a.acv * margin) / 12)), ltv: Math.round(a.acv * margin * life), ltvToCac: round1((a.acv * margin * life) / a.cac), life: round1(life) };
}
