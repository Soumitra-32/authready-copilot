"use client";
import Link from "next/link";
import { useState } from "react";
import { send, useDemo } from "@/lib/store";
import { Loading, Problem, day } from "./ui";
import { Pick } from "./Workspace";

type Draft = { text: string; evidence: { id: string; date: string; summary: string }[]; denialReason: string };
export function LetterView({ initial }: { initial: string }) {
  const { state, error, setError, busy, run } = useDemo("staff"), [id, setId] = useState(initial), [d, setD] = useState<Draft | null>(null), [text, setText] = useState("");
  if (!state) return error ? <div className="wrap"><Problem text={error} /></div> : <Loading />;
  const q = state.requests.find((r) => r.id === id) ?? state.requests.find((r) => r.id === "DEMO-1004")!, waiting = state.reviews.find((r) => r.requestId === q.id && r.kind === "letter" && r.status === "open");
  return (
    <div className="wrap" id="start">
      <div className="flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1 basis-72"><Pick state={state} value={q.id} onChange={(v) => { setId(v); setD(null); setError(null); }} /></div>
        <button className="btn btn-main" disabled={busy} onClick={() => run(async () => { const r = await send<Draft>("/api/letter", { requestId: q.id }); setD(r); setText(r.text); })}>{busy ? "Working…" : "Draft appeal"}</button></div>
      <Problem text={error} />
      <p className="mt-4 border-l-4 border-ink pl-3"><strong>Stated denial reason:</strong> {q.denialReason ?? `None. ${q.id} is “${q.status}”, and appeals are for denied requests.`}</p>
      {d && <div className="mt-6 grid gap-8 lg:grid-cols-[1.7fr_1fr]" data-testid="letter">
        <div className="form-sheet"><div className="form-head"><strong>Draft: clinician approval required</strong><span className="tag">Sample answer (no live AI)</span></div><label className="block p-3"><span className="lab">Letter text, edit as needed</span><textarea className="field min-h-[34rem] leading-relaxed sm:min-h-[30rem]" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} /></label></div>
        <div className="space-y-5"><section><h2>Evidence cited</h2><ul className="mt-1 border-t border-ink">{d.evidence.map((e) => <li key={e.id} className="border-b border-line py-2"><Link href={`/app/check?id=${q.id}`}>{e.id}</Link>, {day(e.date)}<br />{e.summary}{!text.includes(e.id) && <span className="block text-amber">No longer mentioned in the letter</span>}</li>)}</ul></section>
          <section role="status"><h2>Approval</h2>{waiting ? <p className="mt-1">Waiting for the clinician as {waiting.id}. <Link href="/demo-admin">Open the clinician queue</Link></p> : q.status === "Appeal" ? <p className="mt-1">Approved by the clinician. Appeal sent (simulated).</p> : <><p className="mt-1">A clinician must read and approve this letter. It cannot be sent from here.</p><button className="btn btn-main mt-3" disabled={busy || text.trim().length < 40} onClick={() => run(() => send("/api/action", { action: { type: "send_letter", requestId: q.id, text } }))}>Send to clinician for approval</button></>}</section></div>
      </div>}
    </div>
  );
}
