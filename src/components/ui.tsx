import clsx from "clsx";
import { AlertTriangle, CircleAlert, CircleDot, Info, Minus } from "lucide-react";
import type { Severity } from "@/lib/engine";

export function PageHead({ title, children, actions }: { title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return <header className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4"><div><h1 className="text-3xl sm:text-4xl">{title}</h1>{children && <p className="prose-measure mt-2 text-mute">{children}</p>}</div>{actions}</header>;
}
export function Panel({ title, note, children, className, actions, id }: { title?: string; note?: React.ReactNode; children: React.ReactNode; className?: string; actions?: React.ReactNode; id?: string }) {
  return <section id={id} className={clsx("min-w-0 border border-line bg-white p-5 sm:p-6", className)}>{(title || actions) && <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div>{title && <h2 className="text-xl">{title}</h2>}{note && <p className="mt-1 text-[0.95rem] text-mute">{note}</p>}</div>{actions}</div>}{children}</section>;
}
const variants = { primary: "bg-blue text-white hover:bg-blue-dark", quiet: "border border-[#a9b8cc] bg-white text-ink hover:border-navy hover:bg-tint", mint: "bg-mint text-navy hover:bg-white", ghost: "border border-white/45 text-white hover:bg-white/10" };
export const buttonClass = (v: keyof typeof variants = "primary", extra?: string) => clsx("inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] px-4 py-2 font-semibold leading-tight transition-colors disabled:opacity-55", variants[v], extra);
export function Button({ variant = "primary", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) { return <button type="button" {...p} className={buttonClass(variant, className)} />; }
export function Select({ label, value, onChange, options, any, id }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; any?: string; id: string }) {
  return <div className="min-w-0 flex-1 basis-52"><label htmlFor={id} className="mb-1 block text-[0.95rem] font-medium">{label}</label><select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>{any && <option value="">{any}</option>}{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>;
}
const SEV = { critical: [CircleAlert, "text-critical", "Critical"], high: [AlertTriangle, "text-high", "High"], moderate: [CircleDot, "text-moderate", "Moderate"], low: [Minus, "text-low", "Low"] } as const;
export function SeverityTag({ value }: { value: Severity | null }) { if (!value) return <span className="text-mute">Not measured</span>; const [Icon, c, label] = SEV[value]; return <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap font-semibold", c)}><Icon size={16} aria-hidden />{label}</span>; }
export function Figure({ value, label, note, tone }: { value: React.ReactNode; label: string; note?: React.ReactNode; tone?: "blue" | "teal" }) {
  return <div className={clsx("border-l-[3px] pl-4", tone === "teal" ? "border-teal" : tone === "blue" ? "border-blue" : "border-line")}><div className="text-[0.95rem] text-mute">{label}</div><div className="text-3xl font-semibold leading-tight [font-stretch:112%]">{value}</div>{note && <div className="text-[0.9rem] leading-snug text-mute">{note}</div>}</div>;
}
export function Bar({ value, tone = "blue", label }: { value: number; tone?: "blue" | "teal" | "taught"; label: string }) { return <div role="img" aria-label={`${label}: ${value} out of 100`} className="h-2 w-full bg-tint"><div className={clsx("h-full rounded-r-[3px]", { blue: "bg-blue", teal: "bg-teal", taught: "bg-taught" }[tone])} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>; }
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) { return <div className="border border-dashed border-[#a9b8cc] bg-ground px-5 py-9"><p className="font-semibold">{title}</p>{children && <div className="mt-1 text-mute">{children}</div>}</div>; }
export function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" }) { return <div role="note" className={clsx("flex gap-3 border-l-[3px] px-4 py-3 text-[0.98rem]", tone === "warn" ? "border-taught bg-[#fdf3e9]" : "border-blue bg-tint")}><Info size={19} className="mt-0.5 shrink-0" aria-hidden /><div>{children}</div></div>; }
/** Every indicator carries its method, date and limits. */
export function Method({ formula, limits, asOf = "15 December 2026" }: { formula: React.ReactNode; limits: React.ReactNode; asOf?: string }) {
  return <details className="mt-5 border-t border-line pt-3 text-[0.95rem]"><summary className="font-semibold text-blue-dark">How this is calculated</summary><dl className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-[7rem_1fr]"><dt className="text-mute">Method</dt><dd>{formula}</dd><dt className="text-mute">Data as of</dt><dd>{asOf}, method version 1.0</dd><dt className="text-mute">Limits</dt><dd>{limits}</dd></dl></details>;
}
export const Synthetic = () => <span className="inline-block whitespace-nowrap border border-line bg-ground px-2 text-[0.88rem] text-mute">Synthetic</span>;
export function Table({ head, children, caption }: { head: string[]; children: React.ReactNode; caption: string }) { return <div className="relative -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label={caption}><table className="w-full min-w-[38rem] border-collapse text-[0.98rem]"><caption className="sr-only">{caption}</caption><thead><tr className="border-b-2 border-navy">{head.map((h) => <th key={h} scope="col" className="py-2 pr-4 align-bottom">{h}</th>)}</tr></thead><tbody className="[&_td]:py-2.5 [&_td]:pr-4 [&_td]:align-top [&_tr]:border-b [&_tr]:border-line">{children}</tbody></table></div>; }
