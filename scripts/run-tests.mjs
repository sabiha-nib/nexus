// Runs every suite in parallel and records what actually happened in src/generated/test-results.json.
// Needs a server at BASE_URL for the browser suite; without one those tests are recorded as Not Executed.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "nexus-")); const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const run = (cmd, args, extra = {}) => new Promise((res) => { const p = spawn(cmd, args, { env: { ...process.env, BASE_URL, ...extra } }); let out = ""; p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d)); p.on("error", (e) => res({ code: 1, out: e.message })); p.on("close", (code) => res({ code, out })); });
const up = await fetch(BASE_URL + "/api/health").then((r) => r.ok, () => false);
const LIVE = process.env.LIVE_URL; // Optional: also check a deployed site, one browser at a time so the host does not treat it as an attack.
const [unit, db, e2e, types, live] = await Promise.all([run("npx", ["vitest", "run", "--reporter=json", `--outputFile=${dir}/unit.json`]), run("bash", ["tests/rls.sh"]), up ? run("node", ["scripts/e2e.mjs", `${dir}/e2e.json`]) : null, run("npx", ["tsc", "--noEmit"]), LIVE ? run("node", ["scripts/e2e.mjs", `${dir}/live.json`], { BASE_URL: LIVE, E2E_WORKERS: "1", NODE_USE_ENV_PROXY: "1" }) : null]);
const results = [];
if (existsSync(`${dir}/unit.json`)) for (const f of JSON.parse(readFileSync(`${dir}/unit.json`)).testResults) for (const t of f.assertionResults) results.push({ group: t.ancestorTitles[0], name: t.title, status: t.status === "passed" ? "Passed" : t.status === "failed" ? "Failed" : "Not Executed", ...(t.status === "failed" ? { detail: t.failureMessages[0]?.split("\n")[0].slice(0, 220) } : {}) });
else results.push({ group: "Calculations", name: "Unit suite", status: "Failed", detail: unit.out.slice(-200) });
const lines = db.out.split("\n").filter((l) => /^(PASS|FAIL)\|/.test(l)); for (const l of lines) results.push({ group: "Database", name: l.slice(5), status: l.startsWith("PASS") ? "Passed" : "Failed" }); if (db.code) results.push({ group: "Database", name: "Database suite completed", status: "Failed", detail: db.out.slice(-200) });
if (existsSync(`${dir}/e2e.json`)) results.push(...JSON.parse(readFileSync(`${dir}/e2e.json`))); else results.push({ group: "Functional", name: "Browser suite", status: up ? "Failed" : "Not Executed", detail: up ? e2e.out.slice(-200) : "No server was running" });
if (live && existsSync(`${dir}/live.json`)) results.push(...JSON.parse(readFileSync(`${dir}/live.json`)).map((r) => ({ ...r, group: "Live site", name: `${r.name}` })));
else results.push({ group: "Live site", name: "Browser suite on the deployed site", status: live ? "Failed" : "Not Executed", ...(live ? { detail: live.out.slice(-200) } : {}) });
results.push({ group: "Live site", name: "Behaviour under heavy traffic", status: "Not Executed", detail: "Four headless browsers from one address were refused by the host's automatic protection. No load test was run." });
results.push({ group: "Build", name: "TypeScript strict check", status: types.code ? "Failed" : "Passed", ...(types.code ? { detail: types.out.slice(0, 200) } : {}) });
results.push({ group: "AI", name: "Quality of live model output", status: "Blocked", detail: "No model credentials are configured. Rejection of bad output was tested with a stand-in." });
results.push({ group: "Security", name: "Sign-in and role checks with a real user session", status: "Not Executed", detail: "There is no sign-in screen. Role rules were tested directly in PostgreSQL." });
results.push({ group: "Security", name: "Independent penetration test", status: "Not Executed" });
results.push({ group: "Accessibility", name: "Screen reader review by a person", status: "Not Executed" });
writeFileSync("src/generated/test-results.json", JSON.stringify({ generatedAt: new Date().toISOString(), target: "Production build, tested locally", results }, null, 1) + "\n");
const n = (s) => results.filter((r) => r.status === s).length; for (const r of results.filter((r) => r.status === "Failed")) console.log(`FAILED ${r.group}: ${r.name}\n  ${r.detail ?? ""}`); console.log(`Passed ${n("Passed")}, failed ${n("Failed")}, not executed ${n("Not Executed")}, blocked ${n("Blocked")}`); process.exitCode = n("Failed") ? 1 : 0;
