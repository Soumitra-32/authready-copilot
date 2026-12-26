import type { AuthRequest, Evidence, Finding, Sandbox, Status } from "./types";
import { payer, rule } from "@/data/rules";

export const DAY = 86400000;
export const TRANSITIONS: Record<Status, Status[]> = {
  Draft: ["Checked"], Checked: ["Clinician review"], "Clinician review": ["Needs correction", "Ready to submit"], "Needs correction": ["Checked"],
  "Ready to submit": ["Submitted"], Submitted: ["More information requested", "Approved", "Denied"], "More information requested": ["Clinician review"],
  Approved: [], Denied: ["Appeal"], Appeal: [],
};
export const canMove = (a: Status, b: Status) => TRANSITIONS[a].includes(b);

export type Check = { ruleId: string; label: string; labelEs: string; state: "met" | "missing" | "warning" | "waived" | "info"; detail: string; detailEs: string };
export type Evaluation = { eligibility: { active: boolean; planMatch: boolean; inNetwork: boolean }; authRequired: boolean; redFlag: boolean; checks: Check[]; findings: Finding[]; readinessScore: number; denialRisk: "High" | "Medium" | "Low" };
type Input = Pick<AuthRequest, "id" | "patientAlias" | "payerId" | "diagnosisCode" | "procedureCode" | "clinician" | "serviceDate" | "coverageStart" | "coverageEnd" | "planMatch" | "inNetwork" | "redFlag" | "therapyMentioned" | "status">;

export function evaluate(q: Input, evidence: Evidence[], others: Pick<AuthRequest, "id" | "patientAlias" | "payerId" | "procedureCode" | "status">[] = [], now = Date.now()): Evaluation {
  const p = payer(q.payerId), docs = evidence.filter((e) => e.requestId === q.id), svc = Date.parse(q.serviceDate);
  const age = (e: Evidence) => (now - Date.parse(e.date)) / DAY;
  const active = svc >= Date.parse(q.coverageStart) && (!q.coverageEnd || svc <= Date.parse(q.coverageEnd));
  const checks: Check[] = [];
  const add = (ruleId: string, label: string, labelEs: string, state: Check["state"], detail: string, detailEs: string) => checks.push({ ruleId, label, labelEs, state, detail, detailEs });

  add("R6-ACTIVE", "Coverage active on the service date", "Cobertura activa en la fecha del servicio", active ? "met" : "missing", active ? "Simulated payer response: active" : "Simulated payer response: coverage ended before the service date", active ? "Respuesta simulada: activa" : "Respuesta simulada: la cobertura terminó antes del servicio");
  add("R6-PLAN", "Member and plan match", "El miembro y el plan coinciden", q.planMatch ? "met" : "missing", q.planMatch ? "Simulated payer response: match" : "Simulated payer response: this member is under a different plan", q.planMatch ? "Respuesta simulada: coincide" : "Respuesta simulada: el miembro tiene otro plan");
  add("R6-NETWORK", "Clinician in network", "Médico en la red", q.inNetwork ? "met" : "warning", q.inNetwork ? "Simulated payer response: in network" : "Simulated payer response: out of network", q.inNetwork ? "Respuesta simulada: en la red" : "Respuesta simulada: fuera de la red");

  if (!p.authRequired) add("R6-NOAUTH", "Authorization required", "Autorización requerida", "info", `${p.name} does not require authorization for this procedure`, `${p.name} no exige autorización para este procedimiento`);
  else {
    const codes = !!q.diagnosisCode && !!q.procedureCode;
    add("R3-CODES", "Diagnosis and procedure codes", "Códigos de diagnóstico y procedimiento", codes ? "met" : "missing", codes ? `${q.diagnosisCode}, ${q.procedureCode}` : "A code is missing from the order", codes ? `${q.diagnosisCode}, ${q.procedureCode}` : "Falta un código en la orden");
    add("R3-CLIN", "Ordering clinician", "Médico que ordena", q.clinician ? "met" : "missing", q.clinician || "No clinician named", q.clinician || "Sin médico indicado");
    const exams = docs.filter((e) => e.type === "exam" && e.patientAlias === q.patientAlias).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    const examOk = exams.length > 0 && age(exams[0]) <= 60;
    add("R3-EXAM", "Exam within 60 days", "Examen en los últimos 60 días", examOk ? "met" : "missing", examOk ? `Exam note ${exams[0].id}, ${Math.max(0, Math.floor(age(exams[0])))} days old` : exams.length ? `Newest exam is ${Math.floor(age(exams[0]))} days old` : "No exam note on file for this patient", examOk ? `Nota de examen ${exams[0].id}` : exams.length ? `El examen más reciente tiene ${Math.floor(age(exams[0]))} días` : "Sin nota de examen para este paciente");
    if (!p.policyKnown) add("R7-UNVERIFIED", "Payer policy verified", "Política de la aseguradora verificada", "warning", `No written lumbar MRI policy on file for ${p.name}, so conservative care cannot be scored`, `No hay política escrita de ${p.name}; no se puede evaluar el tratamiento conservador`);
    else if (q.redFlag) add("R3-THERAPY", "6 weeks of conservative care", "6 semanas de tratamiento conservador", "waived", "Waived because a clinician recorded a red flag", "No se exige porque un médico registró una señal de alarma");
    else {
      const t = docs.filter((e) => e.type === "therapy" && e.patientAlias === q.patientAlias && age(e) >= 0 && age(e) <= 183).map((e) => Date.parse(e.date)).sort((a, b) => a - b);
      const span = t.length > 1 ? Math.round((t[t.length - 1] - t[0]) / DAY) : 0, tOk = span >= 42;
      add("R3-THERAPY", "6 weeks of conservative care", "6 semanas de tratamiento conservador", tOk ? "met" : "missing",
        tOk ? `${t.length} dated notes covering ${span} days` : t.length ? `Dated notes cover only ${span} of 42 days` : q.therapyMentioned ? "The exam mentions physical therapy, but no dated therapy notes are attached" : "No dated therapy notes on file",
        tOk ? `${t.length} notas fechadas que cubren ${span} días` : t.length ? `Las notas cubren solo ${span} de 42 días` : q.therapyMentioned ? "El examen menciona terapia física, pero no hay notas fechadas adjuntas" : "Sin notas de terapia fechadas");
    }
    if (q.redFlag) add("R4-REDFLAG", "Red flag routing", "Señal de alarma", "info", `Recorded in chart: ${q.redFlag}. Needs urgent clinician review`, "Registrada en el expediente. Requiere revisión médica urgente");
  }
  const wrong = docs.filter((e) => e.patientAlias !== q.patientAlias);
  if (docs.length) add("R7-MATCH", "Documents name the same patient", "Los documentos nombran al mismo paciente", wrong.length ? "missing" : "met", wrong.length ? `${wrong.map((e) => e.id).join(", ")} names another patient` : `${docs.length} documents match`, wrong.length ? `${wrong.map((e) => e.id).join(", ")} nombra a otro paciente` : `${docs.length} documentos coinciden`);
  if (docs.some((e) => Date.parse(e.date) > now + 60000)) add("R7-DATE", "Document dates", "Fechas de documentos", "warning", "A document is dated in the future", "Un documento tiene fecha futura");
  const dup = others.find((o) => o.id < q.id && o.patientAlias === q.patientAlias && o.payerId === q.payerId && o.procedureCode === q.procedureCode && !["Denied", "Appeal"].includes(o.status));
  if (dup) add("R7-DUP", "No duplicate request", "Sin solicitud duplicada", "warning", `Same patient, payer and procedure as ${dup.id}`, `Mismo paciente, aseguradora y procedimiento que ${dup.id}`);

  const findings: Finding[] = checks.filter((c) => c.state === "missing" || c.state === "warning" || c.state === "info").map((c) => ({ id: `F-${q.id}-${c.ruleId}`, requestId: q.id, ruleId: c.ruleId, severity: c.state === "missing" ? "blocker" : c.state === "warning" ? "warning" : "info", explanation: c.detail }));
  const b = findings.filter((f) => f.severity === "blocker").length, w = findings.filter((f) => f.severity === "warning").length;
  return { eligibility: { active, planMatch: q.planMatch, inNetwork: q.inNetwork }, authRequired: p.authRequired, redFlag: !!q.redFlag, checks, findings, readinessScore: Math.max(0, 100 - 25 * b - 10 * w), denialRisk: b ? "High" : w ? "Medium" : "Low" };
}

export function deadline(q: Pick<AuthRequest, "payerId" | "urgency">, submittedAt: string) {
  const p = payer(q.payerId), cms = p.planType === "Medicare Advantage" || p.planType === "Medicaid managed care", t = Date.parse(submittedAt);
  if (cms) return q.urgency === "expedited" ? { ruleId: "R1-EXP", dueAt: new Date(t + 3 * DAY).toISOString(), label: "72 hours" } : { ruleId: "R1-STD", dueAt: new Date(t + 7 * DAY).toISOString(), label: "7 calendar days" };
  return { ruleId: "R1-CFG", dueAt: new Date(t + (p.configuredDays ?? 15) * DAY).toISOString(), label: `${p.configuredDays} days, configured for this payer` };
}

export function nextAction(q: AuthRequest, ev: Evaluation, es = false): string {
  const f = ev.findings.find((x) => x.severity === "blocker") ?? ev.findings.find((x) => x.severity === "warning");
  const t = (en: string, s: string) => (es ? s : en);
  switch (q.status) {
    case "Draft": case "Checked": case "Needs correction": {
      if (!ev.authRequired) return es ? rule("R6-NOAUTH").nextActionEs : rule("R6-NOAUTH").nextAction;
      if (f) return es ? rule(f.ruleId).nextActionEs : rule(f.ruleId).nextAction;
      return t(q.status === "Checked" ? "Send to clinician review." : "Run the check.", q.status === "Checked" ? "Envíe a revisión médica." : "Haga la revisión.");
    }
    case "Clinician review": return ev.redFlag ? t("Urgent: a clinician decides on the red-flag case.", "Urgente: un médico decide sobre el caso.") : t("Waiting for the clinician's decision.", "En espera de la decisión del médico.");
    case "Ready to submit": return t("Submit to the payer (simulated).", "Envíe a la aseguradora (simulado).");
    case "Submitted": return q.dueAt && Date.parse(q.dueAt) < Date.now() ? t("Decision overdue. Escalate to the payer.", "Decisión atrasada. Escale a la aseguradora.") : t("Wait for the payer's decision.", "Espere la decisión de la aseguradora.");
    case "More information requested": return t("Answer the payer's question, then return to clinician review.", "Responda a la aseguradora y vuelva a la revisión médica.");
    case "Approved": return t("Schedule the scan.", "Programe el estudio.");
    case "Denied": return t("Draft an appeal that answers the denial reason.", "Prepare una apelación que responda a la razón.");
    case "Appeal": return t("Wait for the appeal decision.", "Espere la decisión de la apelación.");
  }
}
export const evalIn = (s: Sandbox, id: string) => { const q = s.requests.find((r) => r.id === id)!; return evaluate(q, s.evidence, s.requests); };
