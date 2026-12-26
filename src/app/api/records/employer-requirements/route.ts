import { supabase } from "@/lib/db/repository";
import { normalizeSkillText } from "@/lib/engine";
import { loadDataset } from "@/lib/db/repository";
import { requirementForm } from "@/lib/requirement-schema";
/** Production write path. Needs a signed-in user; row level security then decides what that user may write. */
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return Response.json({ error: "Sign in to change production records." }, { status: 401 });
  const db = supabase(token); if (!db) return Response.json({ error: "The database is not configured." }, { status: 503 });
  const { data: auth, error } = await db.auth.getUser(token); if (error || !auth.user) return Response.json({ error: "Your session is not valid. Sign in again." }, { status: 401 });
  const parsed = requirementForm.safeParse(await req.json().catch(() => null)); if (!parsed.success) return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const f = parsed.data; const { data: ds } = await loadDataset(); const match = normalizeSkillText(ds, f.originalText); if (!match) return Response.json({ error: "No known competency matches that wording." }, { status: 422 });
  const one = async (table: string, ref: string) => (await db.from(table).select("*").eq("ref", ref).maybeSingle()).data;
  const [employer, occupation, skill] = await Promise.all([one("employers", f.employerId), one("occupations", f.occupationId), one("skills", match.skillId)]);
  if (!employer || !occupation || !skill) return Response.json({ error: "That employer or occupation is not available to you." }, { status: 404 });
  const { data: signal } = await db.from("job_signals").select("id,source_id").eq("employer_id", employer.id).eq("occupation_id", occupation.id).order("observed_on", { ascending: false }).limit(1).maybeSingle();
  if (!signal) return Response.json({ error: "Add a job signal for this employer and occupation first." }, { status: 422 });
  const { error: write } = await db.from("employer_requirements").insert({ organization_id: employer.organization_id, employer_id: employer.id, occupation_id: occupation.id, skill_id: skill.id, job_signal_id: signal.id, source_id: signal.source_id, original_text: f.originalText, required_level: f.requiredLevel, necessity: f.necessity, observed_on: new Date().toISOString().slice(0, 10) });
  return write ? Response.json({ error: "Your role does not allow this change." }, { status: 403 }) : Response.json({ ok: true }, { status: 201 });
}
