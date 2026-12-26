/**
 * SYNTHETIC demonstration dataset. No real organisation, employer, institution or person is represented.
 * Deterministic: same input → same records, so seed SQL, tests and the UI always agree.
 */
import type * as T from "./types";
import { SKILL_SPECS } from "./skills";

const pad = (n: number, w = 3) => String(n).padStart(w, "0");
/** Small deterministic hash in [0,1). Used only to vary synthetic values. */
const h = (s: string) => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 15; x = Math.imul(x, 2246822507); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const rows = (s: string) => s.trim().split("\n").map((l) => l.trim().split("|"));
const levels = (s: string) => s.split(",").map((p) => { const [k, v, flag] = p.trim().split(":"); return { skillId: `sk-${k}`, level: Number(v), flag }; });

const dataSources: T.DataSource[] = rows(`
src-01|Synthetic vacancy postings, Rajshahi|Employer demand|Rajshahi|2026-01-10|2026-12-10|synthetic|0.8|active|Invented postings. Not evidence about any real employer.
src-02|Synthetic vacancy postings, Dhaka|Employer demand|Dhaka|2026-01-10|2026-12-10|synthetic|0.8|active|Invented postings. Small number of employers.
src-03|Synthetic vacancy postings, other divisions|Employer demand|Chattogram, Khulna, Sylhet, Rangpur, Mymensingh|2026-02-04|2026-12-08|synthetic|0.7|active|Thin coverage outside Rajshahi and Dhaka. No Barishal records.
src-04|Synthetic employer competency survey|Employer demand|Bangladesh|2026-03-01|2026-11-20|synthetic|0.75|active|Survey responses are simulated and self-reported by design.
src-05|Synthetic curriculum catalogue|Curriculum|Rajshahi, Dhaka, Chattogram, Khulna|2026-01-05|2026-11-02|synthetic|0.85|active|Course titles and outcomes are written for demonstration.
src-06|Synthetic curriculum mapping review|Curriculum|Bangladesh|2026-02-15|2026-11-18|synthetic|0.75|active|Mapping confidence is illustrative, not the result of a real review panel.
src-07|Synthetic graduate assessment records|Graduate evidence|Bangladesh|2026-04-01|2026-11-30|synthetic|0.8|active|Five cohorts only. Small samples widen uncertainty.
src-08|Synthetic graduate outcome survey|Graduate outcomes|Bangladesh|2026-05-12|2026-12-01|synthetic|0.7|active|Ten of thirty graduates have no outcome on record.
src-09|NEXUS competency library|Taxonomy|Not geographic|2026-01-02|2026-12-01|internal_method|0.8|active|Written for this product. Not an official national qualification framework.
src-10|Bangladesh Bureau of Statistics|Labour statistics|Bangladesh|2026-12-01|2026-12-01|planned_external|0|planned|Not connected. Licensing and access need review.
src-11|National Skills Development Authority|Competency standards|Bangladesh|2026-12-01|2026-12-01|planned_external|0|planned|Not connected. Requires permission to reuse standards.
src-12|Bangladesh Technical Education Board|Curriculum|Bangladesh|2026-12-01|2026-12-01|planned_external|0|planned|Not connected. Curriculum licensing to be confirmed.
src-13|University Grants Commission of Bangladesh|Institutions|Bangladesh|2026-12-01|2026-12-01|planned_external|0|planned|Not connected.
src-14|ILOSTAT|Labour statistics|International|2026-12-01|2026-12-01|planned_external|0|planned|Not connected. National aggregates only.
src-15|World Bank Open Data|Development indicators|International|2026-12-01|2026-12-01|planned_external|0|planned|Not connected. National aggregates only.
`).map(([id, name, category, geography, createdOn, updatedOn, provenance, confidence, status, limitations]) => ({ id, name, category, geography, createdOn, updatedOn, provenance: provenance as T.DataSource["provenance"], confidence: Number(confidence), status: status as T.DataSource["status"], limitations }));

const industries: T.Industry[] = rows(`
ind-software|Software and IT services|Software products, outsourcing and support
ind-data|Data and research services|Analytics, research operations and annotation
ind-fintech|Financial technology|Digital payments, lending and compliance
ind-agri|Agricultural technology|Farm data, advisory and equipment
ind-energy|Renewable energy|Solar design, installation and maintenance
ind-logistics|Logistics and trade|Ports, warehousing and distribution
ind-health|Health services technology|Records, reporting and clinical systems
`).map(([id, name, description]) => ({ id, name, description }));

const institutions: T.Institution[] = rows(`
inst-padma|Padma Riverside University|University|Rajshahi
inst-barind|Barind Technical Institute|Polytechnic institute|Rajshahi
inst-silk|Silk Road Digital Academy|Skills training provider|Rajshahi
inst-buri|Buriganga Applied Sciences University|University|Dhaka
inst-karna|Karnaphuli Engineering College|Engineering college|Chattogram
inst-rupsha|Rupsha Polytechnic College|Polytechnic institute|Khulna
`).map(([id, name, type, division]) => ({ id, organizationId: `org-${id}`, name, type, division: division as T.Division }));

const employers: T.Employer[] = rows(`
emp-silkcity|Silk City Software|ind-software|Rajshahi|51–200|Builds web and mobile products for export clients.
emp-agrisense|Barind AgriSense|ind-agri|Rajshahi|11–50|Sensor and satellite advisory for mango and rice growers.
emp-padmasolar|Padma Solar Works|ind-energy|Rajshahi|51–200|Installs and maintains rooftop and irrigation solar.
emp-mohanagar|Mohanagar Pay Labs|ind-fintech|Dhaka|201–500|Digital wallet and merchant payment products.
emp-dhansiri|Dhansiri Data Services|ind-data|Dhaka|201–500|Analytics and research operations for regional clients.
emp-bayline|Bayline Logistics|ind-logistics|Chattogram|201–500|Warehousing and port-linked distribution.
emp-sundar|Sundar Cloud Systems|ind-software|Khulna|51–200|Managed cloud and security operations.
emp-surma|Surma Health Informatics|ind-health|Sylhet|11–50|Records and reporting systems for clinics.
`).map(([id, name, industryId, division, sizeBand, description]) => ({ id, organizationId: `org-${id}`, name, industryId, division: division as T.Division, sizeBand, description }));

const organizations: T.Organization[] = [
  { id: "org-platform", name: "NEXUS Platform (demonstration)", kind: "platform", isDemo: true },
  ...institutions.map((i) => ({ id: i.organizationId, name: i.name, kind: "institution" as const, isDemo: true })),
  ...employers.map((e) => ({ id: e.organizationId, name: e.name, kind: "employer" as const, isDemo: true })),
];

const skills: T.Skill[] = SKILL_SPECS.map((s) => ({ id: s.id, parentSkillId: s.parent, name: s.name, description: s.description, category: s.category, synonyms: s.synonyms, sourceId: "src-09" }));
const spec = new Map(SKILL_SPECS.map((s) => [s.id, s]));

/** occupation | industry | description | interests | skill:level:flags (m mandatory, p preferred, e emerging+preferred) | employer:division:vacancies … */
const OCC = rows(`
occ-software|Software Developer|ind-software|Designs, builds and maintains software applications.|building,technology|programming:4:m,javascript:4:m,git:3:m,sql:3:m,api-design:3:p,software-testing:3:p,genai:2:e,communication:3:p,problem-solving:4:m|emp-silkcity:Rajshahi:6;emp-mohanagar:Dhaka:5;emp-sundar:Khulna:2;emp-surma:Sylhet:1
occ-data|Data Analyst|ind-data|Turns operational data into evidence for decisions.|numbers,technology,business|sql:4:m,data-analysis:4:m,data-viz:4:m,statistics:3:m,python:3:p,critical-thinking:3:p,communication:4:m,genai:2:e,digital-literacy:4:m|emp-dhansiri:Dhaka:8;emp-mohanagar:Dhaka:3;emp-bayline:Chattogram:2;emp-agrisense:Rajshahi:1
occ-aiml|AI/ML Engineer|ind-data|Builds, evaluates and operates machine learning systems.|numbers,building,technology|python:5:m,machine-learning:4:m,statistics:4:m,mlops:3:e,genai:4:e,sql:3:p,cloud:3:p,git:3:m,critical-thinking:4:p|emp-dhansiri:Dhaka:3;emp-silkcity:Rajshahi:1;emp-agrisense:Rajshahi:1
occ-cyber|Cybersecurity Analyst|ind-software|Monitors, protects and responds to threats against systems.|protecting,technology|cybersecurity:4:m,network-fundamentals:4:m,incident-response:4:m,linux:3:m,python:2:p,risk-compliance:3:p,communication:3:p,problem-solving:4:m|emp-sundar:Khulna:4;emp-mohanagar:Dhaka:3
occ-cloud|Cloud Engineer|ind-software|Builds and runs cloud infrastructure and delivery pipelines.|building,technology|cloud:4:m,linux:4:m,network-fundamentals:3:m,devops:4:m,python:3:p,cybersecurity:3:p,git:3:m,problem-solving:4:p|emp-sundar:Khulna:5;emp-silkcity:Rajshahi:2;emp-dhansiri:Dhaka:2
occ-uiux|UI/UX Designer|ind-software|Researches and designs usable digital products.|creating,people|ui-design:4:m,user-research:3:m,prototyping:4:m,communication:4:m,collaboration:3:p,javascript:2:p,genai:2:e,critical-thinking:3:p|emp-silkcity:Rajshahi:2;emp-mohanagar:Dhaka:2;emp-surma:Sylhet:1
occ-ba|Business Analyst|ind-fintech|Connects business needs to workable solutions.|business,people|requirements-analysis:4:m,communication:4:m,data-analysis:3:m,project-management:3:p,sql:2:p,critical-thinking:4:m,digital-literacy:4:m,financial-analysis:2:p|emp-mohanagar:Dhaka:3;emp-dhansiri:Dhaka:2;emp-bayline:Chattogram:1
occ-solar|Renewable Energy Technician|ind-energy|Installs, tests and maintains renewable energy systems.|hands-on,environment|solar-pv:4:m,electrical-safety:5:m,iot:2:e,problem-solving:4:m,communication:2:p,digital-literacy:2:p,collaboration:3:p|emp-padmasolar:Rajshahi:9;emp-padmasolar:Rangpur:4;emp-agrisense:Rajshahi:2
occ-fintech|Financial Technology Analyst|ind-fintech|Analyses digital finance products, risk and performance.|numbers,business|payments:4:m,financial-analysis:4:m,risk-compliance:4:m,sql:3:m,data-analysis:3:m,data-viz:3:p,python:2:p,critical-thinking:3:p|emp-mohanagar:Dhaka:4;emp-dhansiri:Dhaka:1
occ-agri|Agricultural Technology Specialist|ind-agri|Applies sensing and data to farm decisions.|environment,hands-on,people|precision-agriculture:4:m,iot:3:m,gis:3:m,data-analysis:3:p,communication:4:m,digital-literacy:3:m,problem-solving:3:p,genai:2:e|emp-agrisense:Rajshahi:4;emp-agrisense:Mymensingh:2;emp-padmasolar:Rajshahi:1
occ-supply|Supply Chain Analyst|ind-logistics|Plans inventory and distribution using data.|numbers,business|supply-chain:4:m,data-analysis:3:m,sql:3:p,data-viz:3:p,digital-literacy:4:m,communication:3:p,collaboration:3:m,problem-solving:3:p|emp-bayline:Chattogram:5;emp-dhansiri:Dhaka:1
occ-health|Health Informatics Officer|ind-health|Manages accurate, private health information.|people,technology|health-data:4:m,digital-literacy:4:m,data-analysis:3:m,sql:2:p,cybersecurity:2:p,communication:4:m,collaboration:3:p|emp-surma:Sylhet:4;emp-dhansiri:Dhaka:1
`);
const occupations: T.Occupation[] = OCC.map(([id, title, industryId, description, interests]) => ({ id, title, industryId, description, interests: interests.split(",") }));

const jobSignals: T.JobSignal[] = [];
const employerRequirements: T.EmployerRequirement[] = [];
for (const [occupationId, , , , , skillList, hiring] of OCC) {
  const wanted = levels(skillList);
  hiring.split(";").forEach((entry, ei) => {
    const [employerId, division, vac] = entry.split(":");
    // Every third employer–occupation pair re-posts the same role: demand maths must not count it twice.
    const postings = h(employerId + occupationId) > 0.66 ? 2 : 1;
    for (let p = 0; p < postings; p++) {
      const survey = p === 0 && h(occupationId + ei) > 0.8;
      const sourceId = survey ? "src-04" : division === "Rajshahi" ? "src-01" : division === "Dhaka" ? "src-02" : "src-03";
      const ageDays = Math.floor(h(employerId + occupationId + division + p) * 560) + 5;
      const observedOn = new Date(Date.UTC(2026, 11, 15) - ageDays * 864e5).toISOString().slice(0, 10);
      const signal: T.JobSignal = { id: `js-${pad(jobSignals.length + 1)}`, organizationId: `org-${employerId}`, employerId, occupationId, sourceId, division: division as T.Division, signalType: survey ? "employer_survey" : "vacancy_posting", vacancies: Number(vac), observedOn };
      jobSignals.push(signal);
      wanted.forEach((w, wi) => {
        // Core skills appear for every employer; later ones vary by employer, as they do in practice.
        if (wi > 3 && h(employerId + w.skillId + occupationId) < 0.28) return;
        const wordings = spec.get(w.skillId)!.wordings;
        const drift = ei > 0 && h(w.skillId + employerId) > 0.75 ? -1 : 0;
        employerRequirements.push({
          id: `er-${pad(employerRequirements.length + 1)}`, organizationId: signal.organizationId, employerId, occupationId, skillId: w.skillId, jobSignalId: signal.id, sourceId,
          originalText: wordings[(ei + wi) % wordings.length], requiredLevel: Math.max(1, w.level + drift), necessity: w.flag === "m" ? "mandatory" : "preferred", isEmerging: w.flag === "e", observedOn,
        });
      });
    }
  });
}

/** institution | name | level | field | target occupation | months | skill:taught level[:u = claimed but unsupported] */
const PROG = rows(`
inst-padma|BSc in Computer Science|Bachelor|Computing|occ-software|48|programming:4,javascript:2,sql:3,git:2,software-testing:1:u,statistics:2,problem-solving:3,communication:2
inst-padma|BSc in Statistics and Data Science|Bachelor|Data|occ-data|48|statistics:4,data-analysis:3,python:3,sql:2,critical-thinking:3,data-viz:2
inst-padma|MSc in Artificial Intelligence|Master|Computing|occ-aiml|18|python:4,machine-learning:4,statistics:4,critical-thinking:3,genai:2,git:1:u
inst-padma|BBA in Business Systems|Bachelor|Business|occ-ba|48|requirements-analysis:2,communication:3,financial-analysis:3,digital-literacy:3,project-management:2
inst-barind|Diploma in Renewable Energy|Diploma|Energy|occ-solar|24|solar-pv:3,electrical-safety:4,problem-solving:2,collaboration:2,digital-literacy:2
inst-barind|Diploma in Computer Technology|Diploma|Computing|occ-software|36|programming:3,javascript:2,sql:2,network-fundamentals:2,digital-literacy:4
inst-barind|Diploma in Agricultural Technology|Diploma|Agriculture|occ-agri|36|precision-agriculture:3,digital-literacy:2,communication:2,iot:1:u
inst-barind|Certificate in Network Operations|Certificate|Computing|occ-cyber|12|network-fundamentals:3,linux:2,cybersecurity:2
inst-silk|Web Development Bootcamp|Certificate|Computing|occ-software|6|javascript:4,git:3,api-design:2,programming:2,collaboration:3
inst-silk|UI/UX Design Programme|Certificate|Design|occ-uiux|6|ui-design:4,prototyping:3,user-research:1,communication:2
inst-silk|Data Skills for Work|Certificate|Data|occ-data|4|digital-literacy:4,data-viz:3,data-analysis:2,sql:2
inst-silk|Cloud Practitioner Track|Certificate|Computing|occ-cloud|5|cloud:3,linux:2,git:2
inst-buri|BSc in Data Science|Bachelor|Data|occ-data|48|sql:4,data-analysis:4,python:4,statistics:3,data-viz:3,machine-learning:2,communication:2
inst-buri|BSc in Financial Technology|Bachelor|Finance|occ-fintech|48|financial-analysis:4,payments:3,risk-compliance:2,data-analysis:2,sql:2
inst-buri|BSc in Software Engineering|Bachelor|Computing|occ-software|48|programming:4,javascript:3,software-testing:3,git:3,api-design:3,sql:3,problem-solving:3,collaboration:3
inst-buri|MSc in Business Analytics|Master|Business|occ-ba|18|data-analysis:4,requirements-analysis:3,communication:3,critical-thinking:4,sql:3,project-management:3
inst-karna|BSc in Cybersecurity|Bachelor|Computing|occ-cyber|48|cybersecurity:4,network-fundamentals:4,linux:3,incident-response:2,python:2,problem-solving:3
inst-karna|BSc in Logistics Engineering|Bachelor|Logistics|occ-supply|48|supply-chain:3,data-analysis:2,digital-literacy:3,collaboration:3,problem-solving:3
inst-karna|BSc in Electrical Engineering|Bachelor|Energy|occ-solar|48|electrical-safety:4,solar-pv:2,iot:3,problem-solving:4,programming:2
inst-karna|Postgraduate Diploma in Cloud Systems|Postgraduate diploma|Computing|occ-cloud|12|cloud:4,devops:3,linux:4,network-fundamentals:3,cybersecurity:2
inst-rupsha|Diploma in Health Informatics|Diploma|Health|occ-health|24|health-data:3,digital-literacy:3,data-analysis:2,cybersecurity:1:u
inst-rupsha|Diploma in Cloud Support|Diploma|Computing|occ-cloud|24|linux:3,network-fundamentals:3,cloud:2,digital-literacy:3
inst-rupsha|Diploma in Supply Operations|Diploma|Logistics|occ-supply|24|supply-chain:2,digital-literacy:3,communication:2,collaboration:2
inst-rupsha|Certificate in Farm Technology|Certificate|Agriculture|occ-agri|9|precision-agriculture:2,iot:2,gis:1:u,communication:3
`);
const COURSE_NAMES = ["Foundations", "Applied Practice", "Studio and Project", "Professional Capstone"];
const programs: T.Program[] = []; const courses: T.Course[] = []; const learningOutcomes: T.LearningOutcome[] = []; const curriculumMappings: T.CurriculumMapping[] = [];
PROG.forEach(([institutionId, name, level, field, targetOccupationId, months, taught], pi) => {
  const id = `prg-${pad(pi + 1, 2)}`; const organizationId = `org-${institutionId}`;
  programs.push({ id, organizationId, institutionId, targetOccupationId, name, level, field, durationMonths: Number(months) });
  const list = levels(taught);
  for (let c = 0; c * 2 < list.length; c++) {
    const courseId = `crs-${pad(courses.length + 1)}`;
    courses.push({ id: courseId, organizationId, programId: id, code: `${field.slice(0, 3).toUpperCase()}-${pi + 1}${c + 1}0`, title: `${field} ${COURSE_NAMES[c]}`, credits: 3 });
    for (const t of list.slice(c * 2, c * 2 + 2)) {
      const s = spec.get(t.skillId)!; const lo = `lo-${pad(learningOutcomes.length + 1)}`;
      const unsupported = t.flag === "u";
      learningOutcomes.push({ id: lo, organizationId, courseId, statement: unsupported ? `Gain awareness of ${s.name.toLowerCase()}` : t.level >= 4 ? s.advanced : s.basic });
      curriculumMappings.push({ id: `cm-${pad(curriculumMappings.length + 1)}`, organizationId, learningOutcomeId: lo, skillId: t.skillId, taughtLevel: t.level, confidence: unsupported ? 0.35 : Math.round((0.7 + h(lo + t.skillId) * 0.25) * 100) / 100, status: unsupported ? "unsupported" : "supported", evidenceNote: unsupported ? "Mentioned in the syllabus, with no assessed activity." : "Outcome statement and an assessed activity both reference this competency." });
    }
  }
  // One outcome per program is left unmapped on purpose. It must never count toward coverage.
  learningOutcomes.push({ id: `lo-${pad(learningOutcomes.length + 1)}`, organizationId, courseId: courses[courses.length - 1].id, statement: "Show professional and ethical conduct in the workplace" });
});

/** cohort | program index | year | per-skill mean score (0–100) */
const COH = rows(`
coh-1|Padma CS 2025|1|2025|programming:62,javascript:34,sql:55,git:30,problem-solving:58,communication:46
coh-2|Padma CS 2026|1|2026|programming:68,javascript:49,sql:58,git:52,problem-solving:63,communication:50
coh-3|Barind Renewable Energy 2026|5|2026|solar-pv:60,electrical-safety:78,problem-solving:48,collaboration:55,digital-literacy:44
coh-4|Buriganga Data Science 2026|13|2026|sql:74,data-analysis:72,python:70,statistics:58,data-viz:52,communication:47
coh-5|Karnaphuli Cybersecurity 2026|17|2026|cybersecurity:70,network-fundamentals:73,incident-response:24,linux:56,problem-solving:60
`);
const cohorts: T.Cohort[] = []; const graduates: T.Graduate[] = []; const assessments: T.Assessment[] = []; const skillEvidence: T.SkillEvidence[] = []; const graduateOutcomes: T.GraduateOutcome[] = [];
const assessmentFor = new Map<string, string>();
COH.forEach(([id, name, progNo, year, scores], ci) => {
  const p = programs[Number(progNo) - 1]; const inst = institutions.find((i) => i.id === p.institutionId)!;
  cohorts.push({ id, organizationId: p.organizationId, institutionId: p.institutionId, programId: p.id, name, graduationYear: Number(year) });
  for (let g = 0; g < 6; g++) {
    const gid = `grd-${pad(graduates.length + 1, 2)}`;
    graduates.push({ id: gid, organizationId: p.organizationId, institutionId: p.institutionId, programId: p.id, cohortId: id, displayCode: `Graduate ${pad(graduates.length + 1, 2)}`, division: g === 5 ? "Dhaka" : inst.division });
    for (const s of levels(scores)) {
      const key = p.organizationId + s.skillId;
      const r = h(gid + s.skillId);
      const type: T.SkillEvidence["evidenceType"] = r < 0.62 ? "assessment" : r < 0.85 ? "portfolio" : "self_report";
      if (type === "assessment" && !assessmentFor.has(key)) {
        const aid = `asm-${pad(assessments.length + 1, 2)}`; assessmentFor.set(key, aid);
        assessments.push({ id: aid, organizationId: p.organizationId, skillId: s.skillId, title: `${spec.get(s.skillId)!.name} practical assessment`, method: "Observed task with scoring guide", maxScore: 100 });
      }
      const spread = Math.round((h(s.skillId + gid) - 0.5) * 26);
      skillEvidence.push({ id: `ev-${pad(skillEvidence.length + 1)}`, organizationId: p.organizationId, graduateId: gid, skillId: s.skillId, assessmentId: type === "assessment" ? assessmentFor.get(key)! : null, evidenceType: type, score: Math.max(0, Math.min(100, s.level + spread + (type === "self_report" ? 15 : 0))), recordedOn: `${year}-${ci % 2 ? "10" : "11"}-${pad(10 + g, 2)}` });
    }
    if (g < 4) {
      const r = h(gid + "o"); const lift = id === "coh-1" ? -1 : 0;
      const status: T.GraduateOutcome["status"] = g === 3 ? (r > 0.5 ? "seeking" : "further_study") : r > 0.88 ? "self_employed" : "employed";
      const working = status === "employed" || status === "self_employed";
      graduateOutcomes.push({ id: `go-${pad(graduateOutcomes.length + 1, 2)}`, organizationId: p.organizationId, graduateId: gid, status, monthsToEmployment: working ? Math.round(2 + h(gid + "m") * 5 - lift * 2) : null, fieldRelevance: working ? Math.round(58 + h(gid + "f") * 34 + lift * 10) : null, skillUtilization: working ? Math.round(52 + h(gid + "u") * 36 + lift * 8) : null, employerSatisfaction: status === "employed" && g !== 1 ? Math.round((3.2 + h(gid + "s") * 1.5) * 10) / 10 : null, recordedOn: `2026-1${g % 2}-20` });
    }
  }
});

const careerPathways: T.CareerPathway[] = rows(`
occ-data|occ-aiml|Add machine learning, model operations and stronger Python.
occ-software|occ-cloud|Add cloud platforms, Linux and delivery automation.
occ-software|occ-aiml|Add statistics and machine learning.
occ-cloud|occ-cyber|Add incident response and security controls.
occ-uiux|occ-ba|Add requirements analysis and data skills.
occ-ba|occ-fintech|Add payments and compliance knowledge.
occ-data|occ-fintech|Add financial analysis and payments knowledge.
occ-solar|occ-agri|Add GIS and precision agriculture for irrigation work.
occ-supply|occ-data|Add statistics and stronger SQL.
occ-health|occ-data|Add statistics and visualisation.
`).map(([a, b, description], i) => ({ id: `cp-${pad(i + 1, 2)}`, fromOccupationId: a, toOccupationId: b, description }));

const skillRelationships: T.SkillRelationship[] = rows(`
programming|python|prerequisite|0.9
programming|javascript|prerequisite|0.9
programming|git|adjacent|0.7
programming|api-design|prerequisite|0.7
programming|software-testing|adjacent|0.7
python|data-analysis|adjacent|0.6
python|machine-learning|prerequisite|0.8
statistics|machine-learning|prerequisite|0.9
machine-learning|mlops|prerequisite|0.9
machine-learning|genai|adjacent|0.6
sql|data-analysis|adjacent|0.8
data-analysis|data-viz|adjacent|0.9
data-analysis|statistics|adjacent|0.8
network-fundamentals|cybersecurity|prerequisite|0.8
cybersecurity|incident-response|prerequisite|0.9
linux|cloud|prerequisite|0.7
cloud|devops|adjacent|0.8
git|devops|prerequisite|0.6
ui-design|prototyping|adjacent|0.9
user-research|requirements-analysis|adjacent|0.6
requirements-analysis|project-management|adjacent|0.6
financial-analysis|payments|adjacent|0.6
payments|risk-compliance|adjacent|0.8
electrical-safety|solar-pv|prerequisite|0.9
iot|precision-agriculture|adjacent|0.7
gis|precision-agriculture|adjacent|0.7
data-analysis|supply-chain|adjacent|0.6
health-data|risk-compliance|adjacent|0.4
critical-thinking|problem-solving|adjacent|0.8
communication|collaboration|adjacent|0.7
digital-literacy|data-analysis|prerequisite|0.6
`).map(([a, b, relation, strength], i) => ({ id: `sr-${pad(i + 1, 2)}`, skillId: `sk-${a}`, relatedSkillId: `sk-${b}`, relation: relation as T.SkillRelationship["relation"], strength: Number(strength) }));

const learningRecommendations: T.LearningRecommendation[] = SKILL_SPECS.map((s, i) => ({ id: `lr-${pad(i + 1, 2)}`, skillId: s.id, title: `Build ${s.name.toLowerCase()} through a real task`, projectBrief: s.project, assessmentCriteria: s.criterion, hoursPerLevel: s.category === "Transferable" ? 18 : s.category === "Technical" ? 36 : 30 }));

const interventionPlans: T.InterventionPlan[] = rows(`
1|javascript|Replace static web labs with a component-based studio|Course redesign|Taught depth sits below employer requirements.|in_delivery|4|10
1|git|Require reviewed pull requests in every project course|Teaching practice|Cohort evidence improved after a pilot, but remains below requirement.|in_delivery|3|4
1|api-design|Add an API design project to the third year|New module|Employers ask for it. No learning outcome covers it.|proposed|3|6
5|iot|Add panel monitoring with low-cost sensors|New module|Emerging requirement with no current coverage.|proposed|2|4
5|solar-pv|Extend supervised commissioning hours|Work placement|Employers require commissioning as well as installation.|approved|4|8
13|communication|Client briefing assessment in each data project|Teaching practice|Demonstrated communication trails technical skills.|approved|4|3
13|data-viz|Dashboard clinic with practitioner feedback|Workshop series|Evidence shows weaker visual communication.|proposed|4|3
17|incident-response|Simulated security operations exercise|New module|Largest measured gap in the cohort.|approved|4|8
7|gis|Assessed mapping field assignment|New module|Employers require GIS. No outcome covers it.|proposed|3|5
10|user-research|Community usability testing placement|Work placement|Taught at introductory level only.|proposed|3|5
`).map(([p, skill, title, type, rationale, status, target, weeks], i) => { const prog = programs[Number(p) - 1]; return { id: `ip-${pad(i + 1, 2)}`, organizationId: prog.organizationId, programId: prog.id, skillId: `sk-${skill}`, title, interventionType: type, rationale, status: status as T.InterventionPlan["status"], targetLevel: Number(target), effortWeeks: Number(weeks) }; });

export const SEED: T.Dataset = { organizations, institutions, industries, employers, occupations, skills, skillRelationships, jobSignals, employerRequirements, programs, courses, learningOutcomes, curriculumMappings, cohorts, graduates, assessments, skillEvidence, graduateOutcomes, careerPathways, learningRecommendations, interventionPlans, dataSources };
