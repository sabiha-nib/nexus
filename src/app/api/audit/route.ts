import { listRuns } from "@/lib/db/repository";
export const dynamic = "force-dynamic";
export async function GET() { return Response.json(await listRuns(), { headers: { "cache-control": "no-store" } }); }
