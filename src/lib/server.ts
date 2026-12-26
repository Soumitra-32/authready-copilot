import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { Role, Sandbox, type AuditEvent, type Signed } from "./types";

const devSecret = randomBytes(32).toString("hex");
function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) throw new Error("SESSION_SECRET is not configured");
  return (globalThis as { __ar?: string }).__ar ??= devSecret;
}
const mac = (scope: string, text: string) => createHmac("sha256", secret()).update(`${scope}:${text}`).digest("base64url");
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

const COOKIE = "ar_session";
export const SESSION_MINUTES = 30;
const Session = z.object({ role: Role, sid: z.string(), exp: z.number() });
export type Session = z.infer<typeof Session>;

export async function readSession(): Promise<Session | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig || !same(sig, mac("session", body))) return null;
  try {
    const s = Session.parse(JSON.parse(Buffer.from(body, "base64url").toString()));
    return s.exp > Date.now() ? s : null;
  } catch { return null; }
}
export async function startSession(role: "staff" | "clinician-admin") {
  const s: Session = { role, sid: randomBytes(9).toString("hex"), exp: Date.now() + SESSION_MINUTES * 60000 };
  const body = Buffer.from(JSON.stringify(s)).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${mac("session", body)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL, path: "/", maxAge: SESSION_MINUTES * 60 });
  return s;
}

export const sign = (state: Sandbox): Signed => ({ state, sig: mac("sandbox", JSON.stringify(state)) });
export function openSigned(signed: Signed): Sandbox {
  if (!same(signed.sig, mac("sandbox", JSON.stringify(signed.state)))) throw new HttpError(409, "The demo data was altered or is out of date, so the server refused it. Reset the demo to continue.", "bad_signature");
  if (Date.now() - Date.parse(signed.state.createdAt) > 7 * 86400000) throw new HttpError(409, "This demo is older than 7 days. Reset it to continue.", "expired_state");
  return structuredClone(signed.state);
}
export function audit(s: Sandbox, e: Omit<AuditEvent, "id" | "time">) {
  s.seq += 1;
  s.audit = [{ id: `AU-${s.seq}`, time: new Date().toISOString(), ...e }, ...s.audit].slice(0, 100);
}

export class HttpError extends Error { constructor(public status: number, message: string, public code = "error", public signed?: Signed) { super(message); } }
export async function body<T>(req: Request, schema: z.ZodType<T>, limit = 300_000): Promise<T> {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Requests from other sites are not accepted.", "bad_origin");
  if (Number(req.headers.get("content-length") ?? 0) > limit) throw new HttpError(413, "The request is too large.", "too_large");
  const text = await req.text();
  if (text.length > limit) throw new HttpError(413, "The request is too large.", "too_large");
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new HttpError(400, "The request is not valid JSON.", "invalid_json"); }
  const r = schema.safeParse(json);
  if (!r.success) throw new HttpError(400, `Check this field: ${r.error.issues[0]?.path.join(".") || "request"}. ${r.error.issues[0]?.message ?? ""}`, "invalid_input");
  return r.data;
}
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try { return await fn(); } catch (e) {
    if (e instanceof HttpError) return Response.json({ error: e.message, code: e.code, signed: e.signed }, { status: e.status });
    console.error("request failed", e instanceof Error ? e.name : "unknown");
    return Response.json({ error: "Something went wrong on the server. Try again.", code: "server_error" }, { status: 500 });
  }
}
const hits = new Map<string, number[]>();
export function allowLive(key: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const take = (k: string, max: number) => { const h = (hits.get(k) ?? []).filter((t) => now - t < 60000); if (h.length >= max) return false; h.push(now); hits.set(k, h); return true; };
  return take(`v:${key}`, 8) && take("instance", 60);
}
