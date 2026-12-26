import type { Metadata } from "next";
import { CopyText } from "@/components/copy-text";
import { Defs, Doc, DocHead, Section } from "@/components/site";
import { Table } from "@/components/ui";
export const metadata: Metadata = { title: "Launch kit" };
const ANNOUNCE = `NEXUS is open for demonstration

Colleges teach. Employers hire. Too often, neither can say exactly where the two part ways.

NEXUS compares what employers require, what programs teach and what graduates can show, on one scale. Each gap links to the records behind it, and each recommendation shows how much alignment it would add.

The demonstration uses synthetic data and needs no account. We are now looking for institutions and employers in Rajshahi to test it with real curricula.

Try the student demo, the administrator demo, or open the Skills Gap Genome and trace a gap to its source.`;
const OUTREACH = `Subject: Which course change would help your graduates most?

Dear [Name],

I am writing about [Program] at [Institution].

NEXUS compares a program's learning outcomes with what employers ask for, and ranks the changes that would close the most important gaps. Each result can be traced to its evidence, so a committee can check it.

I would like to offer a 45-minute session using one of your published syllabi. You would leave with a one-page alignment brief to keep, whatever you decide next.

NEXUS is new. It has no customer results to quote yet, and I would value your criticism as much as your interest.

Would [Day] or [Day] suit you?

[Your name]`;
export default function Page() { return <><DocHead title="Launch kit"><p>NEXUS connects education with economic reality through explainable workforce intelligence. This is the working plan for finding the first 100 customers.</p></DocHead><Doc>
  <Section title="Who we are for"><Defs items={[["Universities and colleges", "Curriculum directors and institutional research offices with a program review coming up."], ["Employers and HR teams", "Hiring the same entry-level role several times a year."], ["Workforce organisations", "Funding training, and asked to show it worked."]]} /></Section>
  <Section title="First 100 customers" intro="Targets. There are no customers today."><Table caption="Acquisition targets" head={["Segment", "Target", "Route in", "Qualifies when"]}>{[["Educational institutions", 50, "Direct outreach, university demonstrations", "A named owner, a review within 12 months and a syllabus they can share"], ["Employers", 35, "Partner introductions, professional networks", "At least 3 entry-level hires a year and a manager who will describe the role"], ["Workforce or research organisations", 15, "Conferences, research publications", "A funded program and a need to report outcomes"]].map((r) => <tr key={r[0]}><td className="font-semibold">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td></tr>)}<tr><td className="font-semibold">Total</td><td className="font-semibold">{50 + 35 + 15}</td><td></td><td></td></tr></Table></Section>
  <Section title="Channels"><Defs items={[["Direct institutional outreach", "Ten tailored messages a week, each about one named program."], ["Employer partnerships", "Employers invite the colleges they hire from."], ["University demonstrations", "Live session on the institution's own syllabus."], ["Education conferences", "Show the Genome with a volunteer's program."], ["Research publications", "Publish the method and its limits for criticism."], ["Professional networks", "HR and alumni groups in Rajshahi and Dhaka."], ["Pilot programs", "The main step to a paid contract."]]} /></Section>
  <Section title="Demonstration" intro="45 minutes."><ol className="list-decimal space-y-1.5 pl-5"><li>Ask which program worries them, and why. 5 minutes.</li><li>Show its closest match in the Genome, and open one evidence record. 10 minutes.</li><li>Change one assumption in the simulator together. 10 minutes.</li><li>Print the alignment brief. 5 minutes.</li><li>Show the audit center and say what the product cannot do. 5 minutes.</li><li>Agree the pilot question, owner and date. 10 minutes.</li></ol></Section>
  <Section title="Pilot and conversion"><Defs items={[["Length", "8 weeks, 1 to 3 programs, at least 3 employers."], ["Success", "The committee accepts at least one evidence-backed change, and most mappings survive its review."], ["Conversion", "Decision meeting in week 7. Any pilot fee is credited to the first year."], ["Pricing to test", "Institutions from $4,000 a year. Employers from $1,000 a year. Both are proposals."], ["Retention", "A yearly review cycle, a cohort comparison and a named contact."]]} /></Section>
  <Section title="What we will measure"><Table caption="Success metrics" head={["Measure", "Target"]}>{[["Outreach that leads to a demonstration", "15%"], ["Demonstrations that become pilots", "30%"], ["Pilots that become contracts", "50%"], ["Time from first call to pilot", "Under 6 weeks"], ["First-year renewal", "85% or more"], ["Pilots with an approved curriculum change", "70%"]].map((r) => <tr key={r[0]}><td>{r[0]}</td><td className="font-semibold">{r[1]}</td></tr>)}</Table></Section>
  <Section title="Launch announcement"><CopyText label="Copy announcement" text={ANNOUNCE} /></Section><Section title="Message to an institution" intro="Fill in the brackets before sending."><CopyText label="Copy message" text={OUTREACH} /></Section></Doc></>; }
