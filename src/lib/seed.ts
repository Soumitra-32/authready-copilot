import type { AuthRequest, Evidence, ReviewItem, Sandbox } from "./types";
import { payer } from "@/data/rules";
import { deadline, evaluate, DAY } from "./engine";

export function therapyNotes(requestId: string, alias: string, now: number, n0 = 1): Evidence[] {
  return [70, 45, 21].map((d, i) => ({ id: `EV-${requestId.slice(5)}-T${n0 + i}`, requestId, type: "therapy" as const, patientAlias: alias, date: new Date(now - d * DAY).toISOString(), summary: ["Physical therapy visit 1: home exercise plan started", "Physical therapy visit 5: partial improvement, pain persists", "Physical therapy visit 9: plan completed, symptoms continue"][i], state: "on file" as const }));
}
export function seed(sandboxId: string, now = Date.now()): Sandbox {
  const at = (d: number) => new Date(now + d * DAY).toISOString();
  const evidence: Evidence[] = [];
  const ev = (rid: string, type: Evidence["type"], alias: string, d: number, summary: string, state: Evidence["state"] = "on file") => evidence.push({ id: `EV-${rid.slice(5)}-${type[0].toUpperCase()}${evidence.filter((e) => e.requestId === rid).length + 1}`, requestId: rid, type, patientAlias: alias, date: at(d), summary, state });
  const mk = (n: number, alias: string, payerId: string, status: AuthRequest["status"], o: Partial<AuthRequest> & { exam?: number | null; pt?: boolean; examAlias?: string } = {}): AuthRequest => {
    const { exam = -12, pt = true, examAlias, ...rest } = o, id = `DEMO-${n}`;
    ev(id, "order", alias, -8, "Signed order: MRI lumbar spine without contrast");
    if (exam !== null) ev(id, "exam", examAlias ?? alias, exam, "Clinic exam: low back pain with leg symptoms", examAlias ? "mismatch" : exam < -60 ? "expired" : "on file");
    if (pt) evidence.push(...therapyNotes(id, alias, now));
    return { id, patientAlias: alias, payerId, planType: payer(payerId).planType, diagnosisCode: "M54.16", procedureCode: "72148", clinician: "Dr. L. Okafor (demo)", urgency: "standard", serviceDate: at(14), status, readinessScore: null, denialRisk: null, submittedAt: null, dueAt: null, denialReason: null, coverageStart: at(-300), coverageEnd: null, planMatch: true, inNetwork: true, redFlag: null, therapyMentioned: pt, payerNote: null, timeline: [{ at: at(-8), text: "Order received" }], ...rest };
  };
  const sub = (d: number) => ({ submittedAt: at(d) });
  const requests: AuthRequest[] = [
    mk(1001, "Patient A. Rivera", "LONE", "Ready to submit"),
    mk(1002, "Patient B. Chen", "LONE", "Draft", { pt: false, therapyMentioned: true }),
    mk(1003, "Patient C. Osei", "LONE", "Submitted", sub(-9.4)),
    mk(1004, "Patient D. Haddad", "LONE", "Denied", { ...sub(-12), denialReason: "The file does not show 6 weeks of conservative care.", payerNote: "Simulated payer response: denied" }),
    mk(1005, "Patient E. Novak", "LONE", "Clinician review", { pt: false, therapyMentioned: false, redFlag: "progressive leg weakness" }),
    mk(1006, "Patient F. Silva", "BAYOU", "Checked", { coverageEnd: at(-5) }),
    mk(1007, "Patient G. Tran", "PECAN", "Draft"),
    mk(1008, "Patient H. Ortiz", "GULF", "More information requested", { ...sub(-4), payerNote: "Simulated payer response: please send the most recent therapy summary." }),
    mk(1009, "Patient I. Bauer", "BAYOU", "Needs correction", { examAlias: "Patient J. Bauer", planMatch: false }),
    mk(1010, "Patient K. Adeyemi", "BAYOU", "Approved", { ...sub(-10), payerNote: "Simulated payer response: approved" }),
    mk(1011, "Patient L. Moreno", "LONE", "Appeal", { ...sub(-25), denialReason: "The exam note was missing from the file.", payerNote: "Simulated payer response: denied, appeal received" }),
    mk(1012, "Patient A. Rivera", "LONE", "Checked", { exam: -84 }),
  ];
  ev("DEMO-1005", "red-flag note", "Patient E. Novak", -2, "Clinician note: progressive leg weakness recorded");
  for (const q of requests) {
    if (q.submittedAt) { q.dueAt = deadline(q, q.submittedAt).dueAt; q.timeline.push({ at: q.submittedAt, text: "Submitted to payer (simulated)" }); }
    if (q.payerNote) q.timeline.push({ at: at(-2), text: q.payerNote });
    if (q.status !== "Draft") { const e = evaluate(q, evidence, requests, now); q.readinessScore = e.readinessScore; q.denialRisk = e.denialRisk; }
  }
  const reviews: ReviewItem[] = [
    { id: "RV-1", requestId: "DEMO-1005", kind: "content", reason: "Red flag in chart: urgent clinician review", status: "open", decidedBy: null, decisionReason: null },
  ];
  return { v: 1, sandboxId, createdAt: new Date(now).toISOString(), seq: 1, requests, evidence, reviews, audit: [{ id: "AU-1", time: new Date(now).toISOString(), actorRole: "visitor", action: "sandbox.created", entityId: sandboxId, outcome: "12 synthetic requests loaded", aiMode: "none", ruleIds: [] }] };
}
