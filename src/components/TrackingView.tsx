"use client";
import { useState } from "react";
import { deadline, evalIn, nextAction } from "@/lib/engine";
import { payer, rule } from "@/data/rules";
import { source } from "@/data/sources";
import { send, useDemo } from "@/lib/store";
import { Badge, Clock, Loading, Problem, day } from "./ui";

export function TrackingView({ initial }: { initial: string }) {
  const { state, error, setError, busy, run } = useDemo("staff"), [id, setId] = useState(initial), [msg, setMsg] = useState(""), [copied, setCopied] = useState(false);
  if (!state) return error ? <div className="wrap"><Problem text={error} /></div> : <Loading />;
  const q = state.requests.find((r) => r.id === id) ?? state.requests.find((r) => r.id === "DEMO-1003")!, d = q.submittedAt ? deadline(q, q.submittedAt) : null, r = d && rule(d.ruleId), late = q.status === "Submitted" && !!q.dueAt && Date.parse(q.dueAt) < Date.now();
  const act = (action: Record<string, unknown>) => run(async () => { const x = await send<{ message?: string }>("/api/action", { action: { requestId: q.id, ...action } }); setMsg(x.message ?? ""); setCopied(false); });
  const rows = [...state.requests].filter((x) => x.submittedAt || x.status === "Ready to submit").sort((a, b) => (a.status === "Submitted" ? 0 : 1) - (b.status === "Submitted" ? 0 : 1) || (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9"));
  return (
    <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.5fr]" id="start">
      <section><h2>Submitted and ready</h2><ul className="mt-2 border-t border-ink">{rows.map((x) => <li key={x.id} className={`border-b border-line ${x.id === q.id ? "bg-wash shadow-[inset_4px_0_0_var(--color-petrol)]" : ""}`}><button className="block w-full cursor-pointer px-3 py-2.5 text-left" aria-pressed={x.id === q.id} onClick={() => { setId(x.id); setMsg(""); setError(null); }}><span className="flex flex-wrap justify-between gap-x-3"><strong className="text-petrol underline">{x.id}</strong><span>{x.status}</span></span><Clock q={x} compact /></button></li>)}</ul></section>
      <section className="form-sheet self-start">
        <div className="form-head"><strong>{q.id}, {q.patientAlias}</strong><span>{payer(q.payerId).name}</span></div>
        <div className="space-y-5 p-3">
          <div><h2>Decision clock</h2><div className="mt-2"><Clock q={q} /></div></div>
          {r && d && <p><strong>Rule {r.id}:</strong> {r.textEn} Applied here: {d.label}. Source: {source(r.sourceId).title}. <Badge status={r.verificationStatus} /></p>}
          <p><strong>Next action:</strong> {nextAction(q, evalIn(state, q.id))}</p>
          <Problem text={error} />
          <div className="flex flex-wrap gap-2">
            {q.status === "Submitted" && <button className="btn btn-main" disabled={busy || !late} onClick={() => act({ type: "escalate" })}>{late ? "Escalate" : "Escalate when overdue"}</button>}
            {q.status === "Ready to submit" && <button className="btn btn-main" disabled={busy} onClick={() => act({ type: "submit" })}>Submit (simulated)</button>}
            {q.status === "Submitted" && (["Approved", "More information requested", "Denied"] as const).map((o) => <button key={o} className="btn" disabled={busy} onClick={() => act({ type: "simulate_response", outcome: o })}>Simulate: {o.toLowerCase()}</button>)}
            {q.status === "More information requested" && <button className="btn btn-main" disabled={busy} onClick={() => act({ type: "send_to_review" })}>Send answer to clinician review</button>}
          </div>
          {msg && <div role="status" data-testid="escalation"><h2>Escalation message, ready to copy</h2><p className="text-muted">Prepared only. Nothing was sent to a payer.</p><pre className="mt-2 border border-ink p-3 font-sans whitespace-pre-wrap">{msg}</pre><button className="btn mt-2" onClick={() => navigator.clipboard.writeText(msg).then(() => setCopied(true), () => setError("Copy was blocked by the browser. Select the text instead."))}>{copied ? "Copied" : "Copy message"}</button></div>}
          <div><h2>Timeline</h2><ol className="mt-1 border-l-2 border-petrol pl-4">{q.timeline.map((t, i) => <li key={i} className="py-1"><span className="text-muted">{day(t.at)}</span><br />{t.text}</li>)}{q.dueAt && q.status === "Submitted" && <li className="py-1"><span className="text-amber">{day(q.dueAt)}</span><br />Decision due</li>}</ol></div>
        </div>
      </section>
    </div>
  );
}
