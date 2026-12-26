export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ ok: true, service: "authready", time: new Date().toISOString(), aiMode: process.env.ANTHROPIC_API_KEY ? "live" : "sample", sessionSecret: !!process.env.SESSION_SECRET });
}
