"use client";
import clsx from "clsx";
import { BarChart3, BookOpenCheck, Building2, ClipboardList, Compass, FileText, GraduationCap, LayoutDashboard, ListChecks, Menu, Settings2, SlidersHorizontal, Dna, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { MessageKey } from "@/lib/i18n";
import { EvidenceDialog } from "./evidence";
import { Logo } from "./logo";
import { sandboxChanges, useStore } from "./store";

const NAV: [MessageKey | null, [string, MessageKey, LucideIcon][]][] = [
  [null, [["/app", "overview", LayoutDashboard]]],
  ["understand", [["/app/labor-market", "labor", BarChart3], ["/app/employers", "employers", Building2], ["/app/skills-genome", "genome", Dna], ["/app/outcomes", "outcomes", GraduationCap]]],
  ["act", [["/app/curriculum", "curriculum", BookOpenCheck], ["/app/career", "career", Compass], ["/app/learning-plan", "plan", ListChecks], ["/app/simulator", "simulator", SlidersHorizontal], ["/app/reports", "reports", FileText]]],
  ["govern", [["/admin", "admin", Settings2], ["/audit", "audit", ClipboardList]]],
];
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const [open, setOpen] = useState(false); const { t, locale, setLocale, sandbox, setSandbox, mode } = useStore(); const changes = sandboxChanges(sandbox);
  return <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_1fr]">
    <aside className="on-navy no-print sticky top-0 z-30 bg-navy text-white lg:h-dvh lg:overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 lg:px-5 lg:py-5"><Link prefetch={false} href="/" aria-label="NEXUS home"><Logo /></Link><button type="button" className="flex min-h-11 items-center gap-2 px-2 font-semibold lg:hidden" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}{t("menu")}</button></div>
      <nav id="nav" aria-label="Product" className={clsx("max-h-[calc(100dvh-4.5rem)] overflow-y-auto px-2 pb-6 lg:block lg:max-h-none lg:px-3", !open && "hidden")}>
        {NAV.map(([group, items]) => <div key={group ?? "top"} className="mb-4">{group && <p className="mb-1 px-3 text-[0.92rem] text-sky">{t(group)}</p>}<ul>{items.map(([href, key, Icon]) => { const on = path === href || (href === "/admin" && path === "/demo-admin"); return <li key={href}><Link prefetch={false} href={href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={clsx("flex min-h-10 items-center gap-3 rounded-[5px] px-3 leading-tight", on ? "bg-navy-3 font-semibold" : "text-white/85 hover:bg-navy-2 hover:text-white")}><Icon size={18} aria-hidden className={on ? "text-mint" : "text-sky"} />{t(key)}</Link></li>; })}</ul></div>)}
        <button type="button" onClick={() => setLocale(locale === "en" ? "bn" : "en")} className="mx-3 min-h-10 rounded-[5px] border border-white/35 px-3 text-[0.98rem] hover:bg-navy-2" lang={locale === "en" ? "bn" : "en"}>{t("language")}</button>
      </nav>
    </aside>
    <div className="min-w-0">
      <div className="no-print flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line bg-white px-5 py-2.5 text-[0.95rem] sm:px-8"><span><strong className="font-semibold">{t("synthetic")}</strong><span className="text-mute">. {mode === "supabase" ? "Read from Supabase" : "Read from the bundled copy"}.</span></span>{changes > 0 ? <span>Sandbox: {changes} {changes === 1 ? "change" : "changes"} on this device. <button type="button" className="font-semibold text-blue-dark underline" onClick={() => setSandbox((s) => ({ ...s, added: [], removed: [], mappings: {}, events: [{ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Reset sandbox", record: "all changes" }, ...s.events] }))}>Reset</button></span> : <Link prefetch={false} href="/features" className="text-blue-dark underline">What can I try?</Link>}</div>
      <main id="main" className="print-full mx-auto max-w-[78rem] px-5 py-8 sm:px-8">{children}</main>
    </div>
    <EvidenceDialog />
  </div>;
}
