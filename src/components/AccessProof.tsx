"use client";
import Link from "next/link";
import { useState } from "react";
import { ApiError, ensureSandbox, post, startRole, useDemo } from "@/lib/store";
import { Problem } from "./ui";
export function AccessProof() {
  const { state, busy, error, run } = useDemo(), [r, setR] = useState<{ status: number; code: string; text: string } | null>(null);
  const test = () => run(async () => { await startRole("staff"); const signed = await ensureSandbox(); try { await post("/api/action", { signed, action: { type: "review", reviewId: "RV-1", decision: "approve", reason: "Permission test by staff" } }); setR({ status: 200, code: "unexpected", text: "The server allowed this. That is a defect." }); } catch (e) { if (!(e instanceof ApiError)) throw e; setR({ status: e.status, code: e.code, text: e.message }); } });
  const log = state?.audit.find((a) => a.action === "access.denied");
  return (<div className="form-sheet"><div className="form-head"><strong>Permission test</strong><span className="text-muted">POST /api/action</span></div><div className="p-3"><p>This starts a demo staff session, then asks the server to approve a clinical review as staff. The server should refuse.</p><button className="btn btn-main mt-3" disabled={busy} onClick={test}>Test staff access to an admin action</button><Problem text={error} />
    {r && <dl role="status" data-testid="proof" className="mt-4 grid gap-x-5 gap-y-1 border-t border-line pt-3 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">Server response</dt><dd className="font-semibold">HTTP {r.status} {r.status === 403 ? "Forbidden" : ""} ({r.code})</dd><dt className="text-muted">Message</dt><dd>{r.text}</dd><dt className="text-muted">Audit entry</dt><dd>{log ? <>{log.id}, {new Date(log.time).toLocaleTimeString("en-US")}: {log.outcome}. <Link href="/audit#log">See the audit log</Link></> : "Not recorded"}</dd></dl>}</div></div>);
}
