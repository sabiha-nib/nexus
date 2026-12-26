/** Domain records. Field names mirror the SQL columns (camelCase here, snake_case there). */
export type Division =
  | "Rajshahi" | "Dhaka" | "Chattogram" | "Khulna" | "Sylhet" | "Rangpur" | "Barishal" | "Mymensingh";
export const DIVISIONS: Division[] = ["Rajshahi", "Dhaka", "Chattogram", "Khulna", "Sylhet", "Rangpur", "Barishal", "Mymensingh"];

export type SkillCategory = "Technical" | "Data" | "Design" | "Domain" | "Transferable";

export interface Organization { id: string; name: string; kind: "institution" | "employer" | "platform"; isDemo: boolean }
export interface Institution { id: string; organizationId: string; name: string; type: string; division: Division }
export interface Industry { id: string; name: string; description: string }
export interface Employer { id: string; organizationId: string; industryId: string; name: string; division: Division; sizeBand: string; description: string }
export interface Occupation { id: string; industryId: string; title: string; description: string; interests: string[] }
export interface Skill { id: string; parentSkillId: string | null; name: string; description: string; category: SkillCategory; synonyms: string[]; sourceId: string }
export interface SkillRelationship { id: string; skillId: string; relatedSkillId: string; relation: "adjacent" | "prerequisite"; strength: number }
export interface JobSignal { id: string; organizationId: string; employerId: string; occupationId: string; sourceId: string; division: Division; signalType: "vacancy_posting" | "employer_survey"; vacancies: number; observedOn: string }
export interface EmployerRequirement { id: string; organizationId: string; employerId: string; occupationId: string; skillId: string; jobSignalId: string; sourceId: string; originalText: string; requiredLevel: number; necessity: "mandatory" | "preferred"; isEmerging: boolean; observedOn: string }
export interface Program { id: string; organizationId: string; institutionId: string; targetOccupationId: string; name: string; level: string; field: string; durationMonths: number }
export interface Course { id: string; organizationId: string; programId: string; code: string; title: string; credits: number }
export interface LearningOutcome { id: string; organizationId: string; courseId: string; statement: string }
export interface CurriculumMapping { id: string; organizationId: string; learningOutcomeId: string; skillId: string; taughtLevel: number; confidence: number; status: "supported" | "unsupported"; evidenceNote: string }
export interface Cohort { id: string; organizationId: string; institutionId: string; programId: string; name: string; graduationYear: number }
export interface Graduate { id: string; organizationId: string; institutionId: string; programId: string; cohortId: string; displayCode: string; division: Division }
export interface Assessment { id: string; organizationId: string; skillId: string; title: string; method: string; maxScore: number }
export interface SkillEvidence { id: string; organizationId: string; graduateId: string; skillId: string; assessmentId: string | null; evidenceType: "assessment" | "portfolio" | "self_report"; score: number; recordedOn: string }
export interface GraduateOutcome { id: string; organizationId: string; graduateId: string; status: "employed" | "self_employed" | "further_study" | "seeking"; monthsToEmployment: number | null; fieldRelevance: number | null; skillUtilization: number | null; employerSatisfaction: number | null; recordedOn: string }
export interface CareerPathway { id: string; fromOccupationId: string; toOccupationId: string; description: string }
export interface LearningRecommendation { id: string; skillId: string; title: string; projectBrief: string; assessmentCriteria: string; hoursPerLevel: number }
export interface InterventionPlan { id: string; organizationId: string; programId: string; skillId: string; title: string; interventionType: string; rationale: string; status: "proposed" | "approved" | "in_delivery" | "completed"; targetLevel: number; effortWeeks: number }
export interface DataSource { id: string; name: string; category: string; geography: string; createdOn: string; updatedOn: string; provenance: "synthetic" | "planned_external" | "internal_method"; confidence: number; status: "active" | "planned"; limitations: string }

export interface Dataset {
  organizations: Organization[]; institutions: Institution[]; industries: Industry[]; employers: Employer[];
  occupations: Occupation[]; skills: Skill[]; skillRelationships: SkillRelationship[]; jobSignals: JobSignal[];
  employerRequirements: EmployerRequirement[]; programs: Program[]; courses: Course[]; learningOutcomes: LearningOutcome[];
  curriculumMappings: CurriculumMapping[]; cohorts: Cohort[]; graduates: Graduate[]; assessments: Assessment[];
  skillEvidence: SkillEvidence[]; graduateOutcomes: GraduateOutcome[]; careerPathways: CareerPathway[];
  learningRecommendations: LearningRecommendation[]; interventionPlans: InterventionPlan[]; dataSources: DataSource[];
}
export type TableKey = keyof Dataset;

/** Dataset key → SQL table, in foreign-key-safe insert order. */
export const TABLES: [TableKey, string][] = [
  ["organizations", "organizations"], ["dataSources", "data_sources"], ["industries", "industries"],
  ["institutions", "institutions"], ["employers", "employers"], ["occupations", "occupations"], ["skills", "skills"],
  ["skillRelationships", "skill_relationships"], ["jobSignals", "job_signals"], ["employerRequirements", "employer_requirements"],
  ["programs", "programs"], ["courses", "courses"], ["learningOutcomes", "learning_outcomes"],
  ["curriculumMappings", "curriculum_skill_mappings"], ["cohorts", "graduate_cohorts"], ["graduates", "graduate_profiles"],
  ["assessments", "assessments"], ["skillEvidence", "graduate_skill_evidence"], ["graduateOutcomes", "graduate_outcomes"],
  ["careerPathways", "career_pathways"], ["learningRecommendations", "learning_recommendations"], ["interventionPlans", "intervention_plans"],
];
/** The fixed "today" for the demonstration dataset, so every calculation is reproducible. */
export const AS_OF = "2026-12-15";
