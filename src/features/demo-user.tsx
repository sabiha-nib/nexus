"use client";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { GenomeStrand } from "@/components/genome";
import { useNames, useStore, useStored } from "@/components/store";
import { Bar, Figure, PageHead, Panel, Synthetic, buttonClass } from "@/components/ui";
import { careerMatches, learningPlan, normalizeLevel } from "@/lib/engine";
import { DEMO_PROFILE, usePlan, useProfile } from "./profile";
export function DemoUser() {
  const { ds } = useStore(); const n = useNames(); const [, setProfile] = useProfile(); const [, setPlan] = usePlan(); const [loaded, setLoaded] = useStored<boolean>("nexus.demoLoaded", false);
  useEffect(() => { if (!loaded) { setProfile(DEMO_PROFILE); setPlan({ occupationId: "occ-software", hours: 8, created: new Date().toISOString(), done: {} }); setLoaded(true); } }, [loaded, setLoaded, setPlan, setProfile]);
  const matches = useMemo(() => careerMatches(ds, DEMO_PROFILE), [ds]); const top = matches.find((m) => m.occupation.id === "occ-software")!; const plan = learningPlan(ds, "occ-software", DEMO_PROFILE, 8); const have = new Map(DEMO_PROFILE.skills.map((s) => [s.skillId, s])); const req = [...top.gaps.map((g) => [g.skillId, g.required] as const), ...top.matched.map((s) => [s, normalizeLevel(have.get(s)!.level)] as const)];
  return <><PageHead title="Student workspace" actions={<Link className={buttonClass()} href="/app/learning-plan">Continue my plan</Link>}>You are exploring as an invented computer science student in Rajshahi. The profile and plan are already filled in, and you can change anything. <Synthetic /></PageHead>
    <div className="mb-6 grid gap-6 sm:grid-cols-3"><Figure tone="blue" value={`${top.readiness}%`} label="Ready for Software Developer" note="Everything entered" /><Figure tone="teal" value={`${top.verifiedReadiness}%`} label="Ready on evidence alone" note="Skills you can show" /><Figure value={`${plan.length} milestones`} label="In your plan" note={`${plan.at(-1)?.endWeek} weeks at 8 hours a week`} /></div>
    <div className="grid items-start gap-6 xl:grid-cols-[1.35fr_1fr]"><Panel title="Your skills against the job" note="For you, the orange strand is your current level. Teal marks are skills you can evidence."><GenomeStrand rows={req.map(([id, required]) => { const s = have.get(id); return { id, name: n(id), required, taught: s ? normalizeLevel(s.level) : null, demonstrated: s?.evidence === "demonstrated" ? normalizeLevel(s.level) : null, severity: null, emerging: id === "sk-genai" }; })} /></Panel>
      <div className="grid gap-6"><Panel title="Careers close to you"><ul className="grid gap-3">{matches.slice(0, 4).map((m) => <li key={m.occupation.id}><div className="flex justify-between"><span className="font-semibold">{m.occupation.title}</span><span>{m.readiness}% ready</span></div><Bar value={m.readiness} label={m.occupation.title} /></li>)}</ul><Link className="mt-4 inline-block font-semibold text-blue-dark underline" href="/app/career">See why, and change my skills</Link></Panel>
        <Panel title="First on your list">{plan[0] && <><p className="text-lg font-semibold">{n(plan[0].skillId)}</p><p>{plan[0].project}.</p><p className="mt-1 text-mute">{plan[0].hours} hours, level {plan[0].fromLevel} to {plan[0].toLevel}.</p></>}<Link className="mt-4 inline-block font-semibold text-blue-dark underline" href="/app/learning-plan">Open the full plan</Link></Panel></div></div></>;
}
