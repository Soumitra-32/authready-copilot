import { z } from "zod";
import { HttpError, audit, body, handle, openSigned, readSession, sign } from "@/lib/server";
import { canMove, deadline, evalIn, nextAction } from "@/lib/engine";
import { therapyNotes } from "@/lib/seed";
import { payer, PAYERS, rule } from "@/data/rules";
import { Signed, type AuthRequest, type Sandbox, type Status } from "@/lib/types";

const rid = z.string().max(20).regex(/^DEMO-\d+$/), day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-05-31").refine((d) => !isNaN(Date.parse(d)), "Use a real date");
const Create = z.object({ type: z.literal("create"), patientAlias: z.string().trim().regex(/^Patient [A-Z]\. [A-Za-z' -]{2,30}$/, "Use a fictional alias such as Patient A. Rivera"), payerId: z.enum(PAYERS.map((p) => p.id) as [string, ...string[]]), diagnosisCode: z.string().trim().regex(/^([A-Z]\d{2}(\.[A-Z0-9]{1,4})?)?$/, "Use a code such as M54.16"), procedureCode: z.string().trim().regex(/^(\d{5})?$/, "Use a 5 digit code such as 72148"), clinician: z.string().trim().max(60), serviceDate: day, askExpedited: z.boolean(), examDate: day.nullable(), therapyDates: z.array(day).max(12), therapyMentioned: z.boolean(), redFlag: z.string().trim().max(120).nullable() });
const Action = z.discriminatedUnion("type", [
  Create,
  z.object({ type: z.literal("check"), requestId: rid }), z.object({ type: z.literal("resolve"), requestId: rid, ruleId: z.string().max(20) }),
  z.object({ type: z.literal("send_to_review"), requestId: rid }), z.object({ type: z.literal("submit"), requestId: rid }),
  z.object({ type: z.literal("simulate_response"), requestId: rid, outcome: z.enum(["Approved", "Denied", "More information requested"]) }),
  z.object({ type: z.literal("escalate"), requestId: rid }), z.object({ type: z.literal("send_letter"), requestId: rid, text: z.string().trim().min(40).max(4000) }),
  z.object({ type: z.literal("move"), requestId: rid, to: z.string().max(40) }),
  z.object({ type: z.literal("review"), reviewId: z.string().max(20), decision: z.enum(["approve", "correction"]), reason: z.string().trim().min(5, "Write a reason of at least 5 characters").max(300) }),
]);
const ADMIN = new Set(["review"]);

export const POST = (req: Request) => handle(async () => {
  const { signed, action: a } = await body(req, z.object({ signed: Signed, action: Action }));
  const ses = await readSession();
  if (!ses) throw new HttpError(401, "Your demo session has ended. Start it again.", "no_session");
  const s = openSigned(signed), now = new Date().toISOString();
  const need = ADMIN.has(a.type) ? "clinician-admin" : "staff";
  const log = (action: string, entityId: string, outcome: string, ruleIds: string[] = []) => audit(s, { actorRole: ses.role, action, entityId, outcome, aiMode: "none", ruleIds: ruleIds.slice(0, 12) });
  if (ses.role !== need) {
    log("access.denied", "reviewId" in a ? a.reviewId : "requestId" in a ? a.requestId : "new", `403: ${ses.role} may not run "${a.type}"`);
    throw new HttpError(403, need === "clinician-admin" ? "Only a clinician-admin can decide a review." : "This action belongs to demo staff. Open the worklist to work as staff.", "forbidden", sign(s));
  }
  const get = (id: string) => { const q = s.requests.find((r) => r.id === id); if (!q) throw new HttpError(404, `${id} does not exist in this demo.`, "not_found"); return q; };
  const reject = (id: string, msg: string) => { log("transition.rejected", id, msg); return new HttpError(409, msg, "wrong_status", sign(s)); };
  const move = (q: AuthRequest, to: Status, text: string) => { if (!canMove(q.status, to)) throw reject(q.id, `${q.id} cannot go from "${q.status}" to "${to}".`); q.status = to; q.timeline.push({ at: now, text }); q.timeline = q.timeline.slice(-40); };
  const score = (q: AuthRequest) => { const e = evalIn(s, q.id); q.readinessScore = e.readinessScore; q.denialRisk = e.denialRisk; return e; };
  const review = (q: AuthRequest, kind: Sandbox["reviews"][number]["kind"], reason: string, letter?: string) => { if (s.reviews.length >= 60) throw new HttpError(409, "The review queue is full. Reset the demo.", "full"); s.seq += 1; s.reviews.push({ id: `RV-${s.seq}`, requestId: q.id, kind, reason, status: "open", decidedBy: null, decisionReason: null, ...(letter ? { letter } : {}) }); };
  const out: Record<string, unknown> = {};

  switch (a.type) {
    case "create": {
      if (s.requests.length >= 40) throw new HttpError(409, "This demo holds 40 requests at most. Reset it to add more.", "full");
      const id = `DEMO-${Math.max(...s.requests.map((r) => +r.id.slice(5))) + 1}`, ref = `EV-${id.slice(5)}`, noon = (d: string) => `${d}T12:00:00.000Z`, p = payer(a.payerId);
      const q: AuthRequest = { id, patientAlias: a.patientAlias, payerId: a.payerId, planType: p.planType, diagnosisCode: a.diagnosisCode, procedureCode: a.procedureCode, clinician: a.clinician, urgency: "standard", serviceDate: noon(a.serviceDate), status: "Draft", readinessScore: null, denialRisk: null, submittedAt: null, dueAt: null, denialReason: null, coverageStart: new Date(Date.now() - 300 * 86400000).toISOString(), coverageEnd: null, planMatch: true, inNetwork: true, redFlag: a.redFlag || null, therapyMentioned: a.therapyMentioned || a.therapyDates.length > 0, payerNote: null, timeline: [{ at: now, text: "Request created. Simulated eligibility checked" }] };
      s.requests.push(q);
      s.evidence.push({ id: `${ref}-O1`, requestId: id, type: "order", patientAlias: a.patientAlias, date: now, summary: "Order entered at intake", state: "on file" });
      if (a.examDate) s.evidence.push({ id: `${ref}-E1`, requestId: id, type: "exam", patientAlias: a.patientAlias, date: noon(a.examDate), summary: "Exam note entered at intake", state: "on file" });
      a.therapyDates.forEach((d, i) => s.evidence.push({ id: `${ref}-T${i + 1}`, requestId: id, type: "therapy", patientAlias: a.patientAlias, date: noon(d), summary: `Physical therapy note ${i + 1} entered at intake`, state: "on file" }));
      const e = evalIn(s, id);
      if (a.askExpedited) review(q, "urgency", "Staff asked for expedited handling. A clinician must confirm urgency");
      log("request.created", id, `Draft. Coverage ${e.eligibility.active ? "active" : "inactive"} (simulated). Authorization ${e.authRequired ? "required" : "not required"}`, ["R6-ACTIVE", "R6-PLAN", "R6-NETWORK"]);
      Object.assign(out, { requestId: id, eligibility: e.eligibility, authRequired: e.authRequired });
      break;
    }
    case "check": {
      const q = get(a.requestId);
      if (q.status === "Draft" || q.status === "Needs correction") move(q, "Checked", "Documentation check run");
      const e = score(q);
      log("request.checked", q.id, `Readiness ${e.readinessScore}, risk ${e.denialRisk}`, e.findings.map((f) => f.ruleId));
      Object.assign(out, { requestId: q.id, evaluation: e, nextAction: nextAction(q, e) });
      break;
    }
    case "resolve": {
      const q = get(a.requestId);
      if (!["Draft", "Checked", "Needs correction", "More information requested"].includes(q.status)) throw reject(q.id, `Evidence for ${q.id} is locked while it is "${q.status}".`);
      const n = s.evidence.filter((e) => e.requestId === q.id).length + 1;
      if (a.ruleId === "R3-THERAPY") s.evidence.push(...therapyNotes(q.id, q.patientAlias, Date.now(), n));
      else if (a.ruleId === "R3-EXAM") s.evidence.push({ id: `EV-${q.id.slice(5)}-E${n}`, requestId: q.id, type: "exam", patientAlias: q.patientAlias, date: new Date(Date.now() - 3 * 86400000).toISOString(), summary: "Clinic exam: follow-up visit note", state: "on file" });
      else if (a.ruleId === "R7-MATCH") s.evidence = s.evidence.filter((e) => e.requestId !== q.id || e.patientAlias === q.patientAlias);
      else if (a.ruleId === "R6-PLAN") q.planMatch = true;
      else if (a.ruleId === "R6-ACTIVE") q.coverageEnd = null;
      else if (a.ruleId === "R3-CODES") { q.diagnosisCode ||= "M54.16"; q.procedureCode ||= "72148"; }
      else if (a.ruleId === "R3-CLIN") q.clinician = "Dr. L. Okafor (demo)";
      else throw new HttpError(400, "This item needs a person to resolve it.", "not_resolvable");
      const e = score(q);
      q.timeline.push({ at: now, text: `Synthetic fix applied: ${rule(a.ruleId).nextAction}` });
      log("evidence.updated", q.id, `Synthetic fix for ${a.ruleId}. Readiness ${e.readinessScore}`, [a.ruleId]);
      Object.assign(out, { requestId: q.id, evaluation: e, nextAction: nextAction(q, e) });
      break;
    }
    case "send_to_review": {
      const q = get(a.requestId), e = score(q);
      if (!e.authRequired) throw reject(q.id, `${q.id} does not need authorization, so there is nothing to review.`);
      move(q, "Clinician review", "Sent to clinician review");
      review(q, "content", e.redFlag ? "Red flag in chart: urgent clinician review" : e.findings.some((f) => f.ruleId === "R7-UNVERIFIED") ? "Payer rule not verified: confirm content" : `Confirm clinical content. Readiness ${e.readinessScore}`);
      log("request.sent_to_review", q.id, "Waiting for clinician", []);
      break;
    }
    case "submit": {
      const q = get(a.requestId), e = score(q);
      if (e.findings.some((f) => f.severity === "blocker")) throw reject(q.id, `${q.id} still has a blocker, so it cannot be submitted.`);
      move(q, "Submitted", "Submitted to payer (simulated)");
      q.submittedAt = now; const d = deadline(q, now); q.dueAt = d.dueAt;
      log("request.submitted", q.id, `Simulated. Decision due in ${d.label}`, [d.ruleId]);
      break;
    }
    case "simulate_response": {
      const q = get(a.requestId);
      move(q, a.outcome, `Simulated payer response: ${a.outcome.toLowerCase()}`);
      q.payerNote = `Simulated payer response: ${a.outcome.toLowerCase()}`;
      if (a.outcome === "Denied") q.denialReason = "The file does not show 6 weeks of conservative care.";
      log("payer.simulated_response", q.id, a.outcome, a.outcome === "Denied" ? ["R2-REASON"] : a.outcome === "Approved" ? [] : ["R7-PENDING"]);
      break;
    }
    case "escalate": {
      const q = get(a.requestId);
      if (q.status !== "Submitted" || !q.submittedAt || !q.dueAt) throw reject(q.id, `Only a submitted request can be escalated. ${q.id} is "${q.status}".`);
      const d = deadline(q, q.submittedAt), late = Date.now() - Date.parse(q.dueAt), days = Math.floor(late / 86400000);
      if (late <= 0) throw reject(q.id, `${q.id} is not overdue yet.`);
      const message = [`Subject: Overdue decision on request ${q.id}`, "", `Request ${q.id} was submitted on ${q.submittedAt.slice(0, 10)}. The decision was due on ${q.dueAt.slice(0, 10)} (${d.label}).`, d.ruleId === "R1-CFG" ? "This deadline comes from the payer configuration in our system." : "This timeframe comes from CMS-0057-F.", `It is now ${days} day${days === 1 ? "" : "s"} overdue. Please send the decision, or tell us today who is handling the case.`, "", "Prior authorization desk (demo clinic)"].join("\n");
      q.timeline.push({ at: now, text: "Escalation message prepared. Nothing was sent" });
      log("request.escalated", q.id, `${days} days overdue. Message prepared, not sent`, [d.ruleId]);
      Object.assign(out, { message, ruleId: d.ruleId, daysOverdue: days });
      break;
    }
    case "send_letter": {
      const q = get(a.requestId);
      if (q.status !== "Denied") throw reject(q.id, `An appeal needs a denied request. ${q.id} is "${q.status}".`);
      if (s.reviews.some((r) => r.requestId === q.id && r.kind === "letter" && r.status === "open")) throw reject(q.id, "A letter for this request is already waiting for the clinician.");
      review(q, "letter", "Appeal letter: clinician approval required", a.text);
      log("letter.sent_to_review", q.id, "Waiting for clinician approval", ["R8-APPEAL"]);
      break;
    }
    case "move": { const q = get(a.requestId); throw reject(q.id, `${q.id} cannot be moved by hand from "${q.status}" to "${a.to}". Use the step for that change.`); }
    case "review": {
      const r = s.reviews.find((x) => x.id === a.reviewId);
      if (!r) throw new HttpError(404, "That review item does not exist.", "not_found");
      if (r.status !== "open") throw new HttpError(409, "That review item is already decided.", "decided");
      const q = get(r.requestId), ok = a.decision === "approve", before = q.status;
      if (r.kind === "content") {
        const e = score(q);
        if (ok && e.findings.some((f) => f.severity === "blocker")) throw reject(q.id, `${q.id} still has a blocker. Request a correction instead.`);
        move(q, ok ? "Ready to submit" : "Needs correction", ok ? "Clinician approved the content" : "Clinician requested a correction");
      } else if (r.kind === "urgency" && ok) { q.urgency = "expedited"; q.timeline.push({ at: now, text: "Clinician confirmed expedited handling" }); if (q.submittedAt && q.status === "Submitted") q.dueAt = deadline(q, q.submittedAt).dueAt; }
      else if (r.kind === "letter" && ok) move(q, "Appeal", "Clinician approved the appeal. Sent (simulated)");
      r.status = ok ? "approved" : "correction"; r.decidedBy = "clinician-admin"; r.decisionReason = a.reason;
      log(ok ? "review.approved" : "review.correction", q.id, `${r.id} (${r.kind}): ${before} to ${q.status}`, r.kind === "letter" ? ["R8-APPEAL"] : []);
      Object.assign(out, { requestId: q.id, before, after: q.status });
      break;
    }
  }
  return Response.json({ ...out, signed: sign(s) });
});
