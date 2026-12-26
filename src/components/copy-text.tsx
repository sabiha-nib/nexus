"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui";
export function CopyText({ text, label }: { text: string; label: string }) { const [state, set] = useState<"idle" | "ok" | "no">("idle"); return <div className="border border-line bg-white p-5 sm:p-7"><div className="prose-measure whitespace-pre-line">{text}</div><Button variant="quiet" className="mt-5" onClick={async () => { try { await navigator.clipboard.writeText(text); set("ok"); } catch { set("no"); } setTimeout(() => set("idle"), 3000); }}>{state === "ok" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{state === "ok" ? "Copied" : state === "no" ? "Select the text to copy it" : label}</Button></div>; }
