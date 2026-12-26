"use client";
import Link from "next/link";
import { useState } from "react";
import { nextAction, type Evaluation } from "@/lib/engine";
import { payer } from "@/data/rules";
import { send, useDemo } from "@/lib/store";
import { Checklist, Clock, Loading, Problem, Score, day } from "./ui";
import { Pick } from "./Workspace";

const FIX: Record<string, string> = { "R3-THERAPY": "Attach sample therapy notes", "R3-EXAM": "Attach a sample exam note", "R7-MATCH": "Remove the wrong document", "R6-PLAN": "Use the corrected plan", "R6-ACTIVE": "Record new sample coverage", "R3-CODES": "Add codes from the order", "R3-CLIN": "Add the ordering clinician" };
export function CheckView({ initial }: { initial: string }) {
  const { state, error, setError, busy, run } = useDemo("staff"), [id, setId] = useState(initial), [ev, setEv] = useState<Evaluation | null>(null), [done, setDone] = useState("");
  if (!state) return error ? <div className="wrap"><Problem text={error} /></div> : <Loading />;
  const q = state.requests.find((r) => r.id === id) ?? state.requests.find((r) => r.id === "DEMO-1002") ?? state.requests[0], docs = state.evidence.filter((e) => e.requestId === q.id);
  const act = (action: Record<string, unknown>, say = "") => run(async () => { const r = await send<{ evaluation?: Evaluation }>("/api/action", { action: { requestId: q.id, ...action } }); if (r.evaluation) setEv(r.evaluation); setDone(say); });
  const blocked = ev?.findings.some((f) => f.severity === "blocker"), editable = ["Draft", "Checked", "Needs correction", "More information requested"].includes(q.status);
  return (
    <div className="wrap" id="start">
      <div className="flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1 basis-72"><Pick state={state} value={q.id} onChange={(v) => { setId(v); setEv(null); setDone(""); setError(null); }} /></div><button className="btn btn-main" disabled={busy} onClick={() => act({ type: "check" })}>{busy ? "Working…" : "Run check"}</button></div>
      <Problem text={error} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>{ev ? <Checklist checks={ev.checks} title={`Evidence checklist, ${q.id}`} meta={payer(q.payerId).name} action={(c) => FIX[c.ruleId] && editable ? <button className="btn mt-2" disabled={busy} onClick={() => act({ type: "resolve", ruleId: c.ruleId }, "Synthetic evidence updated and the check was run again.")}>{FIX[c.ruleId]}</button> : null} />
          : <div className="form-sheet"><div className="form-head"><strong>Evidence checklist, {q.id}</strong><span className="text-muted">Not run yet</span></div><p className="p-3">Press “Run check” to compare this request with the payer’s rules.</p></div>}</div>
        <div className="space-y-5">
          {ev && <><Score e={ev} /><div role="status"><h2>Next action</h2><p className="mt-1" data-testid="next">{nextAction(q, ev)}</p>{done && <p className="mt-1 text-muted">{done}</p>}
            {q.status === "Checked" && ev.authRequired && <button className="btn mt-3" disabled={busy || blocked && !ev.redFlag} onClick={() => act({ type: "send_to_review" }, "Sent to the clinician queue.")}>{blocked ? "Fix blockers before review" : "Send to clinician review"}</button>}
            {q.status === "Clinician review" && <p className="mt-2"><Link href="/demo-admin">Open the clinician queue</Link></p>}
            {q.status === "Ready to submit" && <p className="mt-2"><Link href={`/app/tracking?id=${q.id}`}>Submit it from Tracking</Link></p>}</div></>}
          <div><h2>Chart evidence</h2>{docs.length ? <ul className="mt-1 border-t border-ink">{docs.map((e) => <li key={e.id} className="border-b border-line py-2"><strong>{e.id}</strong>, {day(e.date)}<br />{e.summary}{e.patientAlias !== q.patientAlias && <span className="text-red"> (names {e.patientAlias})</span>}</li>)}</ul> : <p className="mt-1">No documents yet.</p>}</div>
          <div><h2>Status</h2><p className="mt-1">{q.status}</p><div className="mt-1"><Clock q={q} /></div></div>
        </div>
      </div>
    </div>
  );
}
