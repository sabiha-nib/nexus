"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Dataset } from "@/data/types";
import { useNames, useStore } from "./store";

export function Refs({ ids, max = 4 }: { ids: string[]; max?: number }) {
  const { openRef } = useStore(); if (!ids.length) return <span className="text-mute">None</span>;
  return <span className="inline-flex flex-wrap items-center gap-1.5">{ids.slice(0, max).map((id) => <button key={id} type="button" onClick={() => openRef(id)} className="rounded-[3px] border border-line bg-white px-1.5 text-[0.88rem] text-blue-dark underline-offset-2 hover:border-blue hover:underline" aria-label={`Open evidence ${id}`}>{id}</button>)}{ids.length > max && <span className="text-[0.88rem] text-mute">and {ids.length - max} more</span>}</span>;
}
export function describe(ds: Dataset, id: string, n: (id: string) => string): { title: string; rows: [string, string][] } | null {
  const er = ds.employerRequirements.find((r) => r.id === id);
  if (er) return { title: `“${er.originalText}”`, rows: [["Record", "Employer requirement"], ["Employer", n(er.employerId)], ["Occupation", n(er.occupationId)], ["Normalised to", n(er.skillId)], ["Level required", `${er.requiredLevel} of 5`], ["Necessity", er.necessity === "mandatory" ? "Mandatory" : er.isEmerging ? "Preferred, emerging" : "Preferred"], ["Observed", er.observedOn], ["Source", n(er.sourceId)]] };
  const cm = ds.curriculumMappings.find((r) => r.id === id);
  if (cm) { const lo = ds.learningOutcomes.find((l) => l.id === cm.learningOutcomeId)!; const c = ds.courses.find((x) => x.id === lo.courseId)!; return { title: lo.statement, rows: [["Record", "Curriculum mapping"], ["Program", n(c.programId)], ["Course", `${c.code} ${c.title}`], ["Competency", n(cm.skillId)], ["Level taught", `${cm.taughtLevel} of 5`], ["Status", `${cm.status}, confidence ${cm.confidence}`], ["Reviewer note", cm.evidenceNote], ["Source", n("src-06")]] }; }
  const ev = ds.skillEvidence.find((r) => r.id === id);
  if (ev) return { title: `${n(ev.skillId)}: ${ev.score} out of 100`, rows: [["Record", "Graduate skill evidence"], ["Graduate", ds.graduates.find((g) => g.id === ev.graduateId)?.displayCode ?? ""], ["Evidence type", ev.evidenceType.replace("_", " ")], ["Assessment", ds.assessments.find((a) => a.id === ev.assessmentId)?.title ?? "Not applicable"], ["Recorded", ev.recordedOn], ["Source", n("src-07")]] };
  const go = ds.graduateOutcomes.find((r) => r.id === id);
  if (go) return { title: `Outcome: ${go.status.replace("_", " ")}`, rows: [["Record", "Graduate outcome"], ["Months to work", String(go.monthsToEmployment ?? "Not recorded")], ["Field relevance", String(go.fieldRelevance ?? "Not recorded")], ["Skill utilisation", String(go.skillUtilization ?? "Not recorded")], ["Recorded", go.recordedOn], ["Source", n("src-08")]] };
  const js = ds.jobSignals.find((r) => r.id === id);
  if (js) return { title: `${n(js.occupationId)}, ${js.division}`, rows: [["Record", js.signalType === "vacancy_posting" ? "Vacancy posting" : "Employer survey"], ["Employer", n(js.employerId)], ["Vacancies", String(js.vacancies)], ["Observed", js.observedOn], ["Source", n(js.sourceId)]] };
  return null;
}
export function EvidenceDialog() {
  const { ds, ref_, closeRef } = useStore(); const n = useNames(); const el = useRef<HTMLDialogElement>(null); const d = ref_ ? describe(ds, ref_, n) : null;
  useEffect(() => { const x = el.current; if (!x) return; if (ref_ && !x.open) x.showModal(); if (!ref_ && x.open) x.close(); }, [ref_]);
  return <dialog ref={el} onClose={closeRef} onClick={(e) => e.target === el.current && closeRef()} aria-labelledby="ev-title" className="m-auto w-[min(34rem,calc(100vw-2rem))] border-0 bg-white p-0 text-ink"><div className="p-6"><div className="mb-4 flex items-start justify-between gap-4"><div><p className="text-[0.95rem] text-mute">Evidence {ref_}</p><h2 id="ev-title" className="text-xl">{d?.title ?? "Record not found"}</h2></div><button type="button" onClick={closeRef} aria-label="Close evidence" className="grid size-11 shrink-0 place-items-center hover:bg-tint"><X size={20} /></button></div>{d ? <dl className="grid grid-cols-[8.5rem_1fr] gap-y-2 border-t border-line pt-4">{d.rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-mute">{k}</dt><dd>{v}</dd></div>)}</dl> : <p>This record is not in the current dataset. It may have been removed in your sandbox.</p>}<p className="mt-5 text-[0.95rem] text-mute">Synthetic record. It does not describe a real person or organisation.</p></div></dialog>;
}
