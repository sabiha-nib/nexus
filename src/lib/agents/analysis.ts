/** Steps 2–3 and the rule-based provider: retrieve authorised records, bound the context, compute facts. */
import type { Dataset } from "@/data/types";
import * as E from "@/lib/engine";
import type { AgentOutput, AgentRequest } from "./schemas";

export interface AgentContext {
  filters: string; organizations: string[]; records: Record<string, number>;
  /** Only these identifiers may be cited. */
  allowedRefs: Set<string>;
  /** Untrusted free text supplied by the user. Kept apart from facts. */
  userText: string;
  draft: AgentOutput; confidence: number;
}
const MAX_REFS = 60;
const pct = (x: number) => `${x}%`;

export function buildContext(ds: Dataset, req: AgentRequest): AgentContext {
  const skill = (id: string) => ds.skills.find((s) => s.id === id)?.name ?? id;
  const occ = (id?: string) => ds.occupations.find((o) => o.id === id)?.title;
  const finish = (c: Omit<AgentContext, "allowedRefs" | "userText"> & { refs: string[]; userText?: string }): AgentContext => {
    // Every reference the draft cites is retained first, then the context is topped up to the bound.
    const cited = c.draft.findings.flatMap((f) => f.evidenceRefs);
    return { ...c, userText: c.userText ?? "", allowedRefs: new Set([...new Set([...cited, ...c.refs])].slice(0, MAX_REFS)) };
  };
  const none = (filters: string, why: string) => finish({ filters, organizations: [], records: {}, refs: [], confidence: 0, draft: { status: "insufficient_evidence", headline: why, findings: [], nextActions: ["Widen the filters, or add source records for this selection."], limitations: ["No conclusion is drawn when there is no evidence."] } });

  switch (req.agent) {
    case "laborpulse": {
      const { occupationId, industryId, division } = req.input;
      const filters = [occ(occupationId) ?? "All occupations", ds.industries.find((i) => i.id === industryId)?.name ?? "all industries", division ?? "all divisions"].join(", ");
      const demand = E.demandIndicators(ds, req.input as E.Scope);
      if (!demand.length) return none(filters, "There are no employer records for this selection.");
      const top = demand.slice(0, 3); const emerging = demand.filter((d) => d.emergingShare > 0)[0]; const reqs = E.requirementsInScope(ds, req.input as E.Scope);
      const orgs = [...new Set(reqs.map((r) => r.organizationId))]; const conf = E.evidenceConfidence(demand[0].mentions, orgs.length, demand[0].components.recency);
      return finish({ filters, organizations: orgs, records: { "employer requirements": reqs.length, employers: orgs.length, competencies: demand.length }, refs: demand.flatMap((d) => d.evidence), confidence: conf, draft: {
        status: "ok", headline: `${skill(top[0].skillId)} leads demand in this selection.`,
        findings: [
          ...top.map((d) => ({ title: `${skill(d.skillId)}: demand indicator ${d.index}`, detail: `Asked for by ${d.employers} independent ${d.employers === 1 ? "employer" : "employers"}. ${pct(Math.round(d.mandatoryShare * 100))} of requirements call it mandatory; the rest are preferences. Average level required is ${d.requiredProficiency} out of 100.`, kind: "observed" as const, evidenceRefs: d.evidence.slice(0, 6), confidence: d.confidence })),
          ...(emerging ? [{ title: `Emerging: ${skill(emerging.skillId)}`, detail: `Appears as an emerging preference from ${emerging.employers} ${emerging.employers === 1 ? "employer" : "employers"}. It is not yet a mandatory requirement.`, kind: "observed" as const, evidenceRefs: emerging.evidence.slice(0, 6), confidence: emerging.confidence }] : []),
        ],
        nextActions: ["Have a subject lead review these requirements before they change a program.", "Open the Skills Gap Genome to compare them with a curriculum."],
        limitations: ["Vacancy records show what employers advertised, not total occupational demand.", "All records are synthetic."],
      } });
    }
    case "curriculum": {
      const program = ds.programs.find((p) => p.id === req.input.programId); const title = occ(req.input.occupationId);
      if (!program || !title) return none("Unknown program or occupation", "That program or occupation is not on record.");
      const g = E.buildGenome(ds, req.input.occupationId, program.id); const missing = E.prioritizedShortfalls(g).slice(0, 4); const strong = g.rows.filter((r) => r.coverage >= 1).slice(0, 3);
      const measured = g.rows.filter((r) => r.gap !== null).sort((a, b) => b.gap! - a.gap!)[0];
      if (!g.rows.length) return none(program.name, "There are no employer requirements for this occupation.");
      return finish({ filters: `${program.name}, compared with ${title}`, organizations: [program.organizationId], records: { "employer requirements": g.rows.reduce((a, r) => a + r.requirementRefs.length, 0), "curriculum mappings": g.rows.reduce((a, r) => a + r.mappingRefs.length, 0), "graduate evidence": g.rows.reduce((a, r) => a + r.evidenceRefs.length, 0) }, refs: g.rows.flatMap((r) => [...r.mappingRefs, ...r.evidenceRefs, ...r.requirementRefs]), confidence: Math.round((g.rows.reduce((a, r) => a + r.confidence, 0) / g.rows.length) * 100) / 100, draft: {
        status: "ok", headline: `Alignment is ${pct(g.alignmentIndex)}, with ${pct(g.coverage)} of weighted requirements covered.`,
        findings: [
          ...(strong.length ? [{ title: "Existing curriculum: strengths", detail: `${strong.map((r) => skill(r.skillId)).join(", ")} ${strong.length === 1 ? "is" : "are"} taught at or above the level employers ask for.`, kind: "observed" as const, evidenceRefs: strong.flatMap((r) => r.mappingRefs).slice(0, 8), confidence: Math.max(...strong.map((r) => r.confidence)) }] : []),
          ...missing.map((r) => ({ title: `Proposed: ${skill(r.skillId)}`, detail: `${r.intervention} Employers ask for ${r.required}; the curriculum supports ${r.taught ?? 0}.`, kind: "recommendation" as const, evidenceRefs: [...r.mappingRefs, ...r.requirementRefs].slice(0, 6), confidence: r.confidence })),
          ...(measured && measured.gap! > 0 ? [{ title: `Largest measured gap: ${skill(measured.skillId)}`, detail: `Graduates demonstrate ${measured.demonstrated} against a requirement of ${measured.required}. The gap score is ${measured.gap}, based on ${measured.demonstratedGraduates} graduates.`, kind: "observed" as const, evidenceRefs: measured.evidenceRefs.slice(0, 6), confidence: measured.confidence }] : []),
        ],
        nextActions: ["Take the first two proposals to the program committee.", measured ? "Re-assess the same competencies in the next cohort." : "Collect graduate evidence. None is on record for this program."],
        limitations: [measured ? "Graduate evidence comes from small cohorts." : "No verified graduate evidence exists, so coverage cannot be read as proficiency.", "A person must approve any curriculum change.", "All records are synthetic."],
      } });
    }
    case "career": {
      const valid = req.input.skills.filter((s) => ds.skills.some((x) => x.id === s.skillId)); const filters = `${valid.length} skills, ${req.input.interests.length} interests`;
      if (!valid.length) return { ...none(filters, "Add at least one skill to get a readiness estimate."), userText: `${req.input.education}\n${req.input.goal}` };
      const m = E.careerMatches(ds, { interests: req.input.interests, skills: valid }); const top = m.slice(0, 3); const path = ds.careerPathways.find((p) => p.fromOccupationId === top[0].occupation.id);
      return finish({ filters, organizations: [], records: { occupations: m.length, "employer requirements": top.reduce((a, t) => a + t.refs.length, 0) }, refs: top.flatMap((t) => t.refs), userText: `${req.input.education}\n${req.input.goal}`, confidence: top[0].confidence, draft: {
        status: "ok", headline: `${top[0].occupation.title} is the closest match to what you entered.`,
        findings: top.map((t) => ({ title: `${t.occupation.title}: fit ${t.fit}`, detail: `Readiness is ${pct(t.readiness)} on everything you entered, and ${pct(t.verifiedReadiness)} on skills you can evidence. ${t.gaps.length ? `Work on ${t.gaps.slice(0, 3).map((g) => skill(g.skillId)).join(", ")} first.` : "You meet every listed level."}`, kind: "recommendation" as const, evidenceRefs: (t.gaps[0]?.refs ?? t.refs).slice(0, 6), confidence: t.confidence })),
        nextActions: [`Build a development plan for ${top[0].occupation.title}.`, "Turn one self-reported skill into evidence with an assessed project.", ...(path ? [`Later route: ${occ(path.toOccupationId)}. ${path.description}`] : [])],
        limitations: ["This is advice, not a promise of a job, salary or admission.", "Self-reported skills are not verified.", "Employer records are synthetic."],
      } });
    }
    case "workforce": {
      const s = req.input as E.Scope; const od = E.occupationDemand(ds, s); const filters = `${occ(s.occupationId) ?? "All occupations"}, ${s.division ?? "all divisions"}`;
      if (!od.signals.length) return none(filters, `There are no labour-market signals for ${s.division ?? "this selection"}.`);
      const top = od.occupations[0]; const programs = ds.programs.filter((p) => p.targetOccupationId === top.occupationId);
      const genomes = programs.map((p) => ({ p, g: E.buildGenome(ds, top.occupationId, p.id) })); const demand = E.demandIndicators(ds, s);
      const uncovered = demand.map((d) => ({ d, taught: ds.programs.filter((p) => E.mappingsForProgram(ds, p.id).some((m) => m.skillId === d.skillId && E.isSupported(m))).length })).sort((a, b) => a.taught - b.taught || b.d.index - a.d.index)[0];
      const best = genomes.sort((a, b) => b.g.alignmentIndex - a.g.alignmentIndex)[0];
      return finish({ filters, organizations: [...new Set(od.signals.map((x) => x.organizationId))], records: { "job signals": od.signals.length, programs: programs.length, competencies: demand.length }, refs: [...od.unique.map((u) => u.id), ...demand.flatMap((d) => d.evidence)], confidence: E.evidenceConfidence(od.unique.length, od.employers, 0.7), draft: {
        status: "ok", headline: `${top.title} has the most advertised vacancies in this selection.`,
        findings: [
          { title: `${top.title}: ${top.vacancies} advertised vacancies`, detail: `From ${top.employers} ${top.employers === 1 ? "employer" : "employers"}, after removing ${od.duplicates} repeat ${od.duplicates === 1 ? "posting" : "postings"} across the selection.`, kind: "observed", evidenceRefs: top.signals.slice(0, 8), confidence: E.evidenceConfidence(top.signals.length, top.employers, 0.7) },
          { title: `Shared shortage: ${skill(uncovered.d.skillId)}`, detail: `${uncovered.taught} of ${ds.programs.length} programs teach it with supported evidence, while its demand indicator is ${uncovered.d.index}.`, kind: "observed", evidenceRefs: uncovered.d.evidence.slice(0, 6), confidence: uncovered.d.confidence },
          ...(best ? [{ title: "If the best-aligned program were the norm", detail: `${best.p.name} reaches ${pct(best.g.alignmentIndex)} alignment for this occupation. Raising other programs to that level is a modelled target, not a forecast.`, kind: "projection" as const, evidenceRefs: best.g.rows.flatMap((r) => r.mappingRefs).slice(0, 6), confidence: 0.5 }] : []),
        ],
        nextActions: ["Test the shortage in the Strategy Simulator.", "Seek more employer records before making a regional decision."],
        limitations: ["Advertised vacancies are a partial signal of occupational demand.", "Projections depend on the assumptions shown.", "All records are synthetic."],
      } });
    }
    case "outcomes": {
      const c = ds.cohorts.find((x) => x.id === req.input.cohortId); if (!c) return none("Unknown cohort", "That cohort is not on record.");
      const o = E.cohortOutcomes(ds, c.id); if (!o.recorded) return none(c.name, "No outcomes are recorded for this cohort.");
      const prior = ds.cohorts.find((x) => x.organizationId === c.organizationId && x.programId === c.programId && x.graduationYear === c.graduationYear - 1);
      const before = prior ? new Map(E.cohortSkillMeans(ds, prior.id).map((x) => [x.skillId, x])) : null; const now = E.cohortSkillMeans(ds, c.id);
      const change = before ? now.filter((x) => before.has(x.skillId)).map((x) => ({ ...x, prev: before.get(x.skillId)!, delta: E.round1(x.score - before.get(x.skillId)!.score) })).sort((a, b) => b.delta - a.delta)[0] : null;
      const evidence = now.flatMap((x) => x.refs);
      return finish({ filters: c.name, organizations: [c.organizationId], records: { graduates: o.graduates, "outcome records": o.recorded, "skill evidence": evidence.length }, refs: [...o.refs, ...evidence], confidence: o.confidence, draft: {
        status: "ok", headline: `${o.working} of ${o.recorded} graduates with a recorded outcome are working.`,
        findings: [
          { title: "Transition to work", detail: o.months.value === null ? "Time to employment is not recorded." : `Average time to work is ${o.months.value} months, from ${o.months.n} records.`, kind: "observed", evidenceRefs: o.refs, confidence: o.confidence },
          { title: "Use of skills", detail: `Field relevance averages ${o.relevance.value ?? "not recorded"} and skill utilisation ${o.utilization.value ?? "not recorded"} out of 100.`, kind: "observed", evidenceRefs: o.refs, confidence: o.confidence },
          { title: `${o.missing} graduates have no recorded outcome`, detail: "They are left out of every average and are not assumed to be working or seeking work.", kind: "observed", evidenceRefs: o.refs, confidence: 0.9 },
          ...(change ? [{ title: `${skill(change.skillId)} moved from ${change.prev.score} to ${change.score}`, detail: `Compared with ${prior!.name}. The change follows an intervention, but these records cannot show that it was the cause.`, kind: "observed" as const, evidenceRefs: [...change.prev.refs.slice(0, 3), ...change.refs.slice(0, 3)], confidence: 0.55 }] : []),
        ],
        nextActions: ["Follow up with graduates who have no recorded outcome.", "Keep the same assessments next year so cohorts stay comparable."],
        limitations: ["Cohorts are very small. Treat differences as prompts for review.", "Comparison is not evidence of cause.", "All records are synthetic."],
      } });
    }
  }
}
