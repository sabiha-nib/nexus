import { configuredProvider } from "@/lib/agents/providers";
import { loadDataset } from "@/lib/db/repository";
export const dynamic = "force-dynamic";
export async function GET() { const { data, mode } = await loadDataset(); const p = configuredProvider(); return Response.json({ status: "ok", data: mode, records: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])), ai: { provider: p.id, model: p.model, fallback: p.id === "deterministic" }, auditPersistence: Boolean(process.env.NEXUS_AUDIT_TOKEN && process.env.SUPABASE_URL) }, { headers: { "cache-control": "no-store" } }); }
