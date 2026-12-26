import { InvalidAgentRequest, runAgent } from "@/lib/agents/orchestrator";
import { loadDataset, saveRun } from "@/lib/db/repository";
import { limited } from "@/lib/rate-limit";
export const maxDuration = 60;
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (limited(ip)) return Response.json({ error: "Too many analyses in one minute." }, { status: 429 });
  const text = await req.text(); if (text.length > 8000) return Response.json({ error: "The request is too large." }, { status: 413 });
  let body: unknown; try { body = JSON.parse(text); } catch { return Response.json({ error: "The request is not valid JSON." }, { status: 400 }); }
  try { const { data } = await loadDataset(); return Response.json({ run: await runAgent(data, body, { persist: saveRun }) }); }
  catch (e) { if (e instanceof InvalidAgentRequest) return Response.json({ error: `The request was not valid. ${e.message}.` }, { status: 400 }); console.error("Agent run failed", e); return Response.json({ error: "The analysis could not be completed." }, { status: 500 }); }
}
