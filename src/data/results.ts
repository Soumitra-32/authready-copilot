import raw from "./test-results.json";
export type Results = { runAt: string | null; target: string | null; aiMode: string | null; routes: { path: string; status: number; ok: boolean }[]; claims: Record<string, { ok: boolean; detail: string; ms: number }>; security: { name: string; ok: boolean; detail: string }[]; eval: { id: string; kind: string; question: string; ok: boolean; source: boolean; schema: boolean; refusal: boolean; language: boolean; mode: string; detail: string }[]; fairness: { identical: boolean; cases: { requestId: string; readiness: number; risk: string; identical: boolean }[] } | null };
export const RESULTS = raw as unknown as Results;
export const claimStatus = (id: string) => { const c = RESULTS.claims[id]; return !c ? "Not built" : c.ok ? "Passed" : "Failed"; };
export const stamp = (s: string | null) => (s ? new Date(s).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }) + " (UTC+6)" : "never");
