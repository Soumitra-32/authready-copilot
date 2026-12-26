import { z } from "zod";
import { HttpError, allowLive, audit, body, handle, openSigned, readSession, sign } from "@/lib/server";
import { guide } from "@/lib/agents";
import { evalIn } from "@/lib/engine";
import { Lang, Signed } from "@/lib/types";
const In = z.object({ signed: Signed, question: z.string().trim().min(3).max(1000), lang: Lang.optional(), requestId: z.string().max(20).nullable().optional(), history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(1000) })).max(6).default([]) });
export const POST = (req: Request) => handle(async () => {
  const ses = await readSession();
  if (!ses) throw new HttpError(401, "Your demo session has ended. Start it again.", "no_session");
  const i = await body(req, In), s = openSigned(i.signed);
  const q = s.requests.find((r) => r.id === i.requestId);
  const g = await guide(i.question, { lang: i.lang, request: q, findings: q ? evalIn(s, q.id).findings : [], history: i.history, allowLive: () => allowLive(ses.sid) });
  const entity = q?.id ?? s.requests[0].id;
  let reviewId: string | null = null;
  if (g.kind === "refusal" && s.reviews.length < 60) {
    s.seq += 1; reviewId = `RV-${s.seq}`;
    s.reviews.push({ id: reviewId, requestId: entity, kind: "question", reason: `Question declined by the app (${g.refusal}). Needs a person.`, status: "open", decidedBy: null, decisionReason: null });
  }
  audit(s, { actorRole: ses.role, action: g.kind === "refusal" ? "ai.refused" : "ai.answered", entityId: entity, outcome: g.kind === "refusal" ? `Declined: ${g.refusal}; sent to reviewer as ${reviewId}` : "Answer shown with citations", aiMode: g.mode, ruleIds: g.result.citations, agent: "Guide", validation: g.validation, confidence: g.result.confidence, fallback: g.fallback });
  return Response.json({ ...g, reviewId, signed: sign(s) });
});
