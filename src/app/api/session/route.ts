import { z } from "zod";
import { body, handle, readSession, startSession } from "@/lib/server";
export const GET = () => handle(async () => { const s = await readSession(); return Response.json({ role: s?.role ?? "visitor", expiresAt: s?.exp ?? null }); });
export const POST = (req: Request) => handle(async () => {
  const { role } = await body(req, z.object({ role: z.enum(["staff", "clinician-admin"]) }), 1000);
  const s = await startSession(role);
  return Response.json({ role: s.role, expiresAt: s.exp });
});
