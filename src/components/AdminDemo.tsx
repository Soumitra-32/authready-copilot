"use client";
import { useEffect, useState } from "react";
import { evalIn } from "@/lib/engine";
import { send, startRole, useDemo } from "@/lib/store";
import { AuditLog } from "./AuditLog";
import { Checklist, Loading, Problem, day } from "./ui";
export function AdminDemo() {
  const { state, error, busy, run, setError } = useDemo(), [until, setUntil] = useState<number | null>(null), [open, setOpen] = useState<string | null>(null), [reason, setReason] = useState(""), [res, setRes] = useState<{ before: string; after: string; requestId: string } | null>(null);
  useEffect(() => { fetch("/api/session").then((r) => r.json()).then((s) => { if (s.role === "clinician-admin") setUntil(s.expiresAt); }).catch(() => {}); }, []);
  if (!state) return error ? <Problem text={error} /> : <Loading />;
  const start = () => run(async () => { const s = await startRole("clinician-admin"); setUntil(s.expiresAt); });
  if (!until) return <div className="form-sheet max-w-2xl"><div className="form-head"><strong>Sandbox clinician-admin role</strong><span className="text-muted">Ends after 30 minutes</span></div><div className="p-3"><p>You will review what staff prepared: read the evidence, write a reason, then approve it or ask for a correction. Changes affect only your own demo.</p><Problem text={error} /><button className="btn btn-main mt-4" disabled={busy} onClick={start}>Start admin demo</button></div></div>;
  const queue = state.reviews.filter((r) => r.status === "open").sort((a, b) => +(b.kind === "content") - +(a.kind === "content")), done = state.reviews.filter((r) => r.status !== "open"), item = queue.find((r) => r.id === open), q = item && state.requests.find((r) => r.id === item.requestId);
  const decide = (decision: "approve" | "correction") => run(async () => { const r = await send<{ before: string; after: string; requestId: string }>("/api/action", { action: { type: "review", reviewId: item!.id, decision, reason } }, "clinician-admin").catch((e) => { if (e.code === "no_session" || e.code === "forbidden") setUntil(null); throw e; }); setRes(r); setReason(""); setOpen(null); });
  return (<>
    <p className="text-muted">Role: clinician-admin (sandbox) until {new Date(until).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.</p>
    {res && <p role="status" data-testid="decision" className="my-4 border-l-4 border-petrol bg-wash p-3"><strong>{res.requestId}:</strong> status {res.before === res.after ? `stays “${res.after}”, and the review item is closed` : `changed from “${res.before}” to “${res.after}”`}. The newest audit entry is at the top of the log below.</p>}
    <Problem text={error} />
    <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_1.6fr]">
      <section><h2>Review queue ({queue.length})</h2>{queue.length === 0 ? <p className="mt-2 border border-line p-3">The queue is empty. Send a request to review from the Check page, or reset the demo in the worklist.</p> : <ul className="mt-2 border-t border-ink">{queue.map((r) => <li key={r.id} className={`border-b border-line ${open === r.id ? "bg-wash" : ""}`}><button className="block min-h-[44px] w-full cursor-pointer px-2 py-2 text-left" aria-expanded={open === r.id} onClick={() => { setOpen(r.id); setError(null); }}><strong className="text-petrol underline">{r.requestId}</strong> ({r.id}, {r.kind})<br />{r.reason}</button></li>)}</ul>}
        {done.length > 0 && <><h2 className="mt-6">Decided</h2><ul className="mt-2 border-t border-ink">{done.map((r) => <li key={r.id} className="border-b border-line py-2">{r.requestId} ({r.id}): {r.status}. Reason: {r.decisionReason}</li>)}</ul></>}</section>
      <section>{!item || !q ? <p className="border border-line p-4">Open a queue item to see its evidence.</p> : <>
        {item.letter && <><h2>Letter to approve</h2><pre className="my-3 border border-ink p-3 font-sans whitespace-pre-wrap">{item.letter}</pre></>}
        <Checklist title={`${q.id}, ${q.patientAlias}`} meta={q.status} checks={evalIn(state, q.id).checks} />
        <h2 className="mt-5">Chart evidence</h2><ul className="mt-1 border-t border-ink">{state.evidence.filter((e) => e.requestId === q.id).map((e) => <li key={e.id} className="border-b border-line py-2">{e.id}, {day(e.date)}: {e.summary}</li>)}</ul>
        <label className="mt-5 block"><span className="lab">Reason for your decision (required)</span><textarea className="field min-h-20" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <div className="mt-3 flex flex-wrap gap-2"><button className="btn btn-main" disabled={busy || reason.trim().length < 5} onClick={() => decide("approve")}>{item.kind === "question" ? "Mark as answered" : item.kind === "urgency" ? "Confirm urgency" : item.kind === "letter" ? "Approve letter" : "Approve content"}</button><button className="btn btn-stop" disabled={busy || reason.trim().length < 5} onClick={() => decide("correction")}>Request correction</button></div></>}</section>
    </div>
    <section className="mt-10"><h2 className="mb-2">Audit log</h2><AuditLog limit={8} filters={false} /></section></>);
}
