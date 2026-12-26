import { z } from "zod";
import { body, handle } from "@/lib/server";
import { seed } from "@/lib/seed";
import { evaluate } from "@/lib/engine";
/** Matched requests that differ only by sex, ZIP code or language go through the same scoring function. */
export const POST = (req: Request) => handle(async () => {
  await body(req, z.object({}), 1000);
  const s = seed("SB-fairness"), variants = [{ sex: "female", zip: "77002", language: "en" }, { sex: "male", zip: "77002", language: "en" }, { sex: "female", zip: "77036", language: "en" }, { sex: "female", zip: "77002", language: "es" }];
  const cases = s.requests.map((q) => { const results = variants.map((v) => { const e = evaluate({ ...q, ...v }, s.evidence, s.requests); return { ...v, readiness: e.readinessScore, risk: e.denialRisk }; }); return { requestId: q.id, results, identical: results.every((r) => r.readiness === results[0].readiness && r.risk === results[0].risk) }; });
  return Response.json({ cases, identical: cases.every((c) => c.identical) });
});
