import { randomBytes } from "crypto";
import { z } from "zod";
import { body, handle, sign } from "@/lib/server";
import { seed } from "@/lib/seed";
export const POST = (req: Request) => handle(async () => { await body(req, z.object({}), 1000); return Response.json(sign(seed(`SB-${randomBytes(5).toString("hex")}`))); });
