import { z } from "zod";

export const Lang = z.enum(["en", "es"]);
export type Lang = z.infer<typeof Lang>;
export const Status = z.enum(["Draft", "Checked", "Clinician review", "Needs correction", "Ready to submit", "Submitted", "More information requested", "Approved", "Denied", "Appeal"]);
export type Status = z.infer<typeof Status>;
export const PlanType = z.enum(["Medicare Advantage", "Medicaid managed care", "Marketplace", "Employer"]);
export type PlanType = z.infer<typeof PlanType>;
export const Severity = z.enum(["blocker", "warning", "info"]);
export const Role = z.enum(["visitor", "staff", "clinician-admin"]);
export type Role = z.infer<typeof Role>;
const iso = z.string().max(40);
const id = z.string().max(40).regex(/^[A-Za-z0-9-]+$/);

export const User = z.object({ id, role: Role, displayName: z.string(), language: Lang });
export const AuthRequest = z.object({
  id, patientAlias: z.string().max(60), payerId: id, planType: PlanType,
  diagnosisCode: z.string().max(12), procedureCode: z.string().max(12), clinician: z.string().max(60),
  urgency: z.enum(["standard", "expedited"]), serviceDate: iso, status: Status,
  readinessScore: z.number().int().min(0).max(100).nullable(), denialRisk: z.enum(["High", "Medium", "Low"]).nullable(),
  submittedAt: iso.nullable(), dueAt: iso.nullable(), denialReason: z.string().max(300).nullable(),
  coverageStart: iso, coverageEnd: iso.nullable(), planMatch: z.boolean(), inNetwork: z.boolean(),
  redFlag: z.string().max(120).nullable(), therapyMentioned: z.boolean(), payerNote: z.string().max(300).nullable(),
  timeline: z.array(z.object({ at: iso, text: z.string().max(400) })).max(40),
});
export type AuthRequest = z.infer<typeof AuthRequest>;
export const Evidence = z.object({
  id, requestId: id, type: z.enum(["order", "exam", "therapy", "imaging", "red-flag note"]),
  patientAlias: z.string().max(60), date: iso, summary: z.string().max(300), state: z.enum(["on file", "expired", "mismatch"]),
});
export type Evidence = z.infer<typeof Evidence>;
export const Payer = z.object({ id, name: z.string(), planType: PlanType, deadlineRuleId: id, authRequired: z.boolean(), policyKnown: z.boolean(), configuredDays: z.number().nullable() });
export type Payer = z.infer<typeof Payer>;
export const Rule = z.object({ id, textEn: z.string(), textEs: z.string(), condition: z.string(), severity: Severity, nextAction: z.string(), nextActionEs: z.string(), sourceId: id, verificationStatus: z.enum(["verified", "needs verification", "fictional demo policy"]) });
export type Rule = z.infer<typeof Rule>;
export const Source = z.object({ id, title: z.string(), publisher: z.string(), url: z.string(), checkedAt: iso, status: z.string() });
export type Source = z.infer<typeof Source>;
export const Finding = z.object({ id, requestId: id, ruleId: id, severity: Severity, explanation: z.string() });
export type Finding = z.infer<typeof Finding>;
export const ReviewItem = z.object({
  id, requestId: id, kind: z.enum(["content", "urgency", "question", "letter"]), reason: z.string().max(300),
  status: z.enum(["open", "approved", "correction"]), decidedBy: z.string().max(40).nullable(), decisionReason: z.string().max(300).nullable(), letter: z.string().max(4000).optional(),
});
export type ReviewItem = z.infer<typeof ReviewItem>;
export const AuditEvent = z.object({
  id, time: iso, actorRole: Role, action: z.string().max(80), entityId: z.string().max(40), outcome: z.string().max(300),
  aiMode: z.enum(["none", "live", "sample"]), ruleIds: z.array(z.string().max(40)).max(12),
  agent: z.string().max(30).optional(), validation: z.string().max(120).optional(), confidence: z.enum(["high", "medium", "low"]).optional(), fallback: z.boolean().optional(),
});
export type AuditEvent = z.infer<typeof AuditEvent>;
export const Sandbox = z.object({
  v: z.literal(1), sandboxId: id, createdAt: iso, seq: z.number().int(),
  requests: z.array(AuthRequest).max(40), evidence: z.array(Evidence).max(200), reviews: z.array(ReviewItem).max(60), audit: z.array(AuditEvent).max(120),
});
export type Sandbox = z.infer<typeof Sandbox>;
export const Signed = z.object({ state: Sandbox, sig: z.string().max(100) });
export type Signed = z.infer<typeof Signed>;

export const Guidance = z.object({
  answer: z.string().min(1).max(2500), language: Lang, citations: z.array(z.string().max(20)).max(4),
  confidence: z.enum(["high", "medium", "low"]), nextAction: z.string().max(400), needsHuman: z.boolean(),
});
export type Guidance = z.infer<typeof Guidance>;
export const IntakeResult = z.object({
  diagnosisCode: z.string().max(12).nullable(), procedureCode: z.string().max(12).nullable(), clinician: z.string().max(60).nullable(),
  examDate: z.string().nullable(), therapyDates: z.array(z.string()).max(12), therapyMentioned: z.boolean(), redFlag: z.string().max(120).nullable(),
});
export type IntakeResult = z.infer<typeof IntakeResult>;
