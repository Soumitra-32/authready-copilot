import { z } from "zod";
import { HttpError, audit, body, handle, openSigned, readSession, sign } from "@/lib/server";
import { claims } from "@/lib/agents";
import { evalIn } from "@/lib/engine";
import { payer } from "@/data/rules";
import { Signed } from "@/lib/types";
const day = (s: string) => s.slice(0, 10);
export const POST = (req: Request) => handle(async () => {
  const ses = await readSession();
  if (!ses) throw new HttpError(401, "Your demo session has ended. Start it again.", "no_session");
  const i = await body(req, z.object({ signed: Signed, requestId: z.string().max(20) })), s = openSigned(i.signed);
  const q = s.requests.find((r) => r.id === i.requestId);
  if (!q) throw new HttpError(404, "That request does not exist in this demo.", "not_found");
  if (q.status !== "Denied" || !q.denialReason) throw new HttpError(409, `An appeal can only be drafted for a denied request. ${q.id} is "${q.status}".`, "wrong_status");
  const ev = evalIn(s, q.id), docs = s.evidence.filter((e) => e.requestId === q.id && e.patientAlias === q.patientAlias && e.type !== "order").sort((a, b) => a.date.localeCompare(b.date));
  const about = /exam/i.test(q.denialReason) ? "R3-EXAM" : "R3-THERAPY", check = ev.checks.find((c) => c.ruleId === about), met = check?.state === "met";
  const cited = docs.filter((d) => (about === "R3-EXAM" ? d.type === "exam" : d.type === "therapy" || d.type === "exam"));
  const text = [`To: Appeals department, ${payer(q.payerId).name}`, `Re: Request ${q.id}, procedure ${q.procedureCode}, diagnosis code ${q.diagnosisCode}`, "", "We ask you to review the denial of this request.", "", `Your stated reason: "${q.denialReason}"`, "",
    met ? `Our response: the chart contains the evidence you asked for. ${check!.detail}.` : `The evidence for this point is not complete yet: ${check?.detail ?? "no matching record"}. Do not send this letter until it is attached.`, "", "Attached evidence:", ...cited.map((d) => `- ${d.id}, ${day(d.date)}: ${d.summary}`), "", "If you uphold the denial, please send the specific reason and the policy text you relied on. The ordering clinician is available for a peer-to-peer call.", "", `Ordering clinician: ${q.clinician}`, "Signature: ______________________"].join("\n");
  if (claims(text)) throw new HttpError(422, "The draft failed the safety check. Ask a reviewer to write this letter.", "check_failed");
  audit(s, { actorRole: ses.role, action: "ai.letter_drafted", entityId: q.id, outcome: "Appeal draft shown. Clinician approval required", aiMode: "sample", ruleIds: ["R8-APPEAL", about], agent: "Guide", validation: "passed", confidence: met ? "medium" : "low", fallback: true });
  return Response.json({ text, evidence: cited.map((d) => ({ id: d.id, date: d.date, summary: d.summary })), denialReason: q.denialReason, mode: "sample", signed: sign(s) });
});
