import type { Metadata } from "next";
import { Defs, Doc, DocHead, Section } from "@/components/site";
import { Table } from "@/components/ui";
export const metadata: Metadata = { title: "Security and privacy" };
export default function Page() { return <><DocHead title="Security, privacy and responsible AI"><p>What is built today, and what still has to happen before real student or employer data goes in. NEXUS holds no security or legal certification.</p></DocHead><Doc>
  <Section title="Controls in place"><Defs items={[
    ["Tenant isolation", "Every database table has row level security. Only demonstration tenants are publicly readable. Everything else needs a membership in that organisation."],
    ["Least privilege", "The app uses a publishable key that can only read demonstration data. The service-role key is not used anywhere."],
    ["Protected writes", "The production write route needs a valid sign-in token, and the database then applies the user's role. A record cannot be attached to another tenant's employer."],
    ["Demo isolation", "Demo edits stay in the visitor's browser. The public cannot change or delete shared records."],
    ["Audit trail", "Database triggers record who changed which record. Values are left out. AI runs can be added only by the server, using a token stored as a hash."],
    ["Input validation", "Requests are checked against strict schemas. Unknown fields are refused and sizes are capped. Agent runs are limited to 30 a minute per address on each server."],
    ["Output safety", "Text is escaped by the framework. A content security policy blocks outside scripts, frames and connections. CSV exports defuse spreadsheet formulas."],
    ["Uploads", "The app accepts no file uploads."]]} /></Section>
  <Section title="Roles" intro="Enforced by the database, not the interface."><Table caption="Roles" head={["Role", "Can read", "Can change"]}>{[["Platform administrator", "Shared reference data and their tenants", "Occupations, competencies and sources"], ["Institutional administrator", "All records in their institution", "Programs, mappings, evidence and outcomes"], ["Institutional analyst", "Programs and graduate records", "Nothing"], ["Educator", "Programs and curriculum, not graduate records", "Programs, outcomes and mappings"], ["Employer representative", "Their own employer records", "Their own requirements and job signals"], ["Student or graduate", "Their own profile, evidence and outcome", "Nothing yet"], ["Read-only auditor", "Records and logs in their tenant, not graduate records", "Nothing"]].map((r) => <tr key={r[0]}><td className="font-semibold">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</Table></Section>
  <Section title="Responsible AI"><Defs items={[
    ["No invented figures", "Numbers come from fixed rules. If a model states a figure the rules did not calculate, its answer is discarded."],
    ["Evidence for every finding", "Each finding cites records. A reference outside the approved context rejects the answer."],
    ["Uncertainty is shown", "Confidence never reaches 100%. When evidence is missing, the result says so."],
    ["Hostile text", "Text that looks like an instruction to the AI is removed before it reaches a model."],
    ["People decide", "Curriculum, admission and hiring decisions stay with people. NEXUS ranks occupations for a learner. It never ranks learners."],
    ["Protected characteristics", "They are not collected or inferred, and a request that includes one is refused."],
    ["Bias monitoring", "Not built. It needs a consented, separately governed process, because the product holds no demographic data."]]} /></Section>
  <Section title="Data handling policy" intro="The policy for production. Automated retention applies only to demo AI runs today."><Defs items={[
    ["Consent", "Institutions tell learners what is collected and why, and record consent before import."],
    ["Minimisation", "Collect only what an indicator needs. Use codes instead of names in analysis."],
    ["Retention", "Skill evidence for 3 years after graduation, outcomes for 5, audit records for 2. The public demo keeps its newest 500 AI runs."],
    ["Deletion", "Deleting a graduate profile removes its evidence and outcomes in the same step."]]} /></Section>
  <Section title="Before production"><ul className="prose-measure list-disc space-y-1.5 pl-5"><li>Build sign-in, invitations and multi-factor authentication for staff.</li><li>Move rate limits to a shared store or the hosting firewall.</li><li>Replace inline-script allowance in the content policy with per-request tokens.</li><li>Commission an independent penetration test and a privacy impact assessment.</li><li>Get legal review for Bangladesh, and for each new country before launch.</li><li>Set up backups, restore drills, monitoring and an incident plan.</li><li>Automate retention and deletion requests.</li></ul></Section></Doc></>; }
