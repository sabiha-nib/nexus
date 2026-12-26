"use client";
import clsx from "clsx";
/** The Skills Gap Genome strand: two lines (required, taught) joined by a rung at every competency. */
export interface StrandRow { id: string; name: string; required: number; taught: number | null; demonstrated: number | null; severity: "critical" | "high" | "moderate" | "low" | null; emerging: boolean }
const RUNG = { critical: "bg-critical", high: "bg-taught", moderate: "bg-[#c79a00]", low: "bg-teal" };
const path = (pts: [number, number][]) => pts.map(([x, y], i) => { if (!i) return `M${x},${y}`; const [px, py] = pts[i - 1]; const m = (py + y) / 2; return `C${px},${m} ${x},${m} ${x},${y}`; }).join(" ");

export function GenomeStrand({ rows, selected, onSelect, dark, height = 50 }: { rows: StrandRow[]; selected?: string; onSelect?: (id: string) => void; dark?: boolean; height?: number }) {
  const y = (i: number) => i * height + height / 2; const H = rows.length * height;
  const Row = onSelect ? "button" : "div"; const ring = dark ? "ring-navy" : "ring-white";
  return <div className={clsx("text-[0.95rem]", dark && "text-white")}>
    <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1" aria-label="Key">
      {[["bg-blue", "Required by employers", dark && "!bg-sky"], ["bg-taught", "Taught by the program"], ["bg-teal", "Demonstrated by graduates", dark && "!bg-mint"], ["bg-violet", "Emerging competency"]].map(([c, l, d]) => <li key={l as string} className="flex items-center gap-2"><span className={clsx("size-3", l === "Emerging competency" ? "rotate-45" : "rounded-full", c as string, d as string)} />{l}</li>)}
    </ul>
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[7.5rem] right-3 sm:left-[11.5rem]">
        {[0, 25, 50, 75, 100].map((t) => <span key={t} className={clsx("absolute inset-y-0 w-px", dark ? "bg-white/12" : "bg-line")} style={{ left: `${t}%` }} />)}
        <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" fill="none" strokeWidth={2.5}>
          <path className="strand" pathLength={1} vectorEffect="non-scaling-stroke" stroke="#e8822e" opacity={0.75} d={path(rows.map((r, i) => [r.taught ?? 0, y(i)]))} />
          <path className="strand" pathLength={1} vectorEffect="non-scaling-stroke" stroke={dark ? "#9cc0ff" : "#2563d9"} d={path(rows.map((r, i) => [r.required, y(i)]))} />
        </svg>
      </div>
      {rows.map((r) => { const end = r.demonstrated ?? r.taught ?? 0; const lo = Math.min(end, r.required);
        return <Row key={r.id} {...(onSelect ? { type: "button" as const, onClick: () => onSelect(r.id), "aria-pressed": selected === r.id } : {})} style={{ height }} className={clsx("relative flex w-full items-center text-left", onSelect && "hover:bg-tint/70", selected === r.id && "bg-tint")}>
          <span className="flex w-[7.5rem] shrink-0 items-center gap-2 pl-1 pr-3 leading-[1.15] sm:w-[11.5rem]">{r.emerging && <span title="Emerging" className="size-2.5 shrink-0 rotate-45 bg-violet"><span className="sr-only">Emerging. </span></span>}<span className={clsx(selected === r.id && "font-semibold")}>{r.name}</span></span>
          <span className="relative mr-3 h-full flex-1" title={`Required ${r.required}. Taught ${r.taught ?? "not supported"}. Demonstrated ${r.demonstrated ?? "not measured"}.`}>
            <span aria-hidden className={clsx("absolute top-1/2 h-[5px] -translate-y-1/2", r.severity ? RUNG[r.severity] : dark ? "bg-white/30" : "bg-[#b9c6d8]")} style={{ left: `${lo}%`, width: `${Math.abs(r.required - end)}%` }} />
            <i aria-hidden className={clsx("absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2", ring, r.taught === null ? "border-2 border-taught bg-white" : "bg-taught")} style={{ left: `${r.taught ?? 0}%` }} />
            <i aria-hidden className={clsx("absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2", ring, dark ? "bg-sky" : "bg-blue")} style={{ left: `${r.required}%` }} />
            {r.demonstrated !== null && <i aria-hidden className={clsx("absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2", ring, dark ? "bg-mint" : "bg-teal")} style={{ left: `${r.demonstrated}%` }} />}
            <span className="sr-only">Required {r.required}. Taught {r.taught ?? "not supported"}. Demonstrated {r.demonstrated ?? "not measured"}.</span>
          </span>
        </Row>; })}
    </div>
    <div aria-hidden className={clsx("ml-[7.5rem] mr-3 flex justify-between text-[0.88rem] sm:ml-[11.5rem]", dark ? "text-white/70" : "text-mute")}><span>0</span><span>Proficiency</span><span>100</span></div>
  </div>;
}
