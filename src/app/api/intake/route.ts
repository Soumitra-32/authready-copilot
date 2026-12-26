import { z } from "zod";
import { HttpError, allowLive, body, handle, readSession } from "@/lib/server";
import { intake } from "@/lib/agents";
export const POST = (req: Request) => handle(async () => {
  const s = await readSession();
  if (!s) throw new HttpError(401, "Your demo session has ended. Start it again.", "no_session");
  const { note } = await body(req, z.object({ note: z.string().trim().min(10).max(1000) }), 8000);
  return Response.json(await intake(note, () => allowLive(s.sid)));
});
