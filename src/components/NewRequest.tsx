"use client";
import Link from "next/link";
import { useState } from "react";
import { PAYERS, payer } from "@/data/rules";
import { post, send, useDemo } from "@/lib/store";
import type { IntakeResult } from "@/lib/types";
import { Problem } from "./ui";

const d = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const BLANK = { patientAlias: "", payerId: "LONE", diagnosisCode: "", procedureCode: "", clinician: "", serviceDate: "", examDate: "", therapyDates: "", redFlag: "", askExpedited: false, therapyMentioned: false };
const sampleNote = () => `Order for MRI lumbar spine, 72148. Diagnosis M54.16. Ordered by Dr. L. Okafor.\nExam ${d(-9)}: low back pain with leg symptoms, no red flags noted.\nPhysical therapy visits on ${d(-66)}, ${d(-40)} and ${d(-18)}.`;
type Made = { requestId: string; eligibility: { active: boolean; planMatch: boolean; inNetwork: boolean }; authRequired: boolean };
export function NewRequest() {
  const { state, error, busy, run } = useDemo("staff"), [f, setF] = useState(BLANK), [note, setNote] = useState(""), [mode, setMode] = useState(""), [made, setMade] = useState<Made | null>(null);
  const set = (k: keyof typeof BLANK, v: string | boolean) => { setF((x) => ({ ...x, [k]: v })); setMade(null); };
  const apply = (r: IntakeResult, alias?: string) => setF((x) => ({ ...x, patientAlias: alias ?? x.patientAlias, serviceDate: x.serviceDate || d(14), diagnosisCode: r.diagnosisCode ?? "", procedureCode: r.procedureCode ?? "", clinician: r.clinician ?? "", examDate: r.examDate ?? "", therapyDates: r.therapyDates.join(", "), redFlag: r.redFlag ?? "", therapyMentioned: r.therapyMentioned }));
  const read = (n: string, alias?: string) => run(async () => { let r; try { r = await post<{ result: IntakeResult; mode: string }>("/api/intake", { note: n }); } catch { await post("/api/session", { role: "staff" }); r = await post<{ result: IntakeResult; mode: string }>("/api/intake", { note: n }); } apply(r.result, alias); setMode(r.mode); setMade(null); });
  const sample = () => { const n = sampleNote(); setNote(n); setF({ ...BLANK, serviceDate: d(14) }); void read(n, "Patient M. Rivera"); };
  const create = () => run(async () => { const r = await send<Made>("/api/action", { action: { type: "create", patientAlias: f.patientAlias, payerId: f.payerId, diagnosisCode: f.diagnosisCode, procedureCode: f.procedureCode, clinician: f.clinician, serviceDate: f.serviceDate, askExpedited: f.askExpedited, examDate: f.examDate || null, therapyDates: f.therapyDates.split(/[,\s]+/).filter(Boolean), therapyMentioned: f.therapyMentioned, redFlag: f.redFlag || null } }); setMade(r); });
  const text = (k: keyof typeof BLANK, l: string, ph = "", type = "text") => <label className="block"><span className="lab">{l}</span><input className="field" type={type} value={String(f[k])} placeholder={ph} onChange={(e) => set(k, e.target.value)} /></label>;
  return (
    <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.25fr]" id="start">
      <section><h2>1. Read the chart note</h2>
        <button className="btn btn-main mt-3" onClick={sample} disabled={busy}>Use sample patient</button>
        <label className="mt-4 block"><span className="lab">Synthetic chart note</span><textarea className="field min-h-44" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Paste a made-up note with codes and dates like 2026-05-31" /></label>
        <p className="mt-1 text-muted">{note.length} of 1,000 characters. Never paste real patient information.</p>
        <button className="btn mt-3" disabled={busy || note.trim().length < 10} onClick={() => read(note)}>Read note into the form</button>
        {mode && <p className="mt-3" role="status"><span className="tag">{mode === "live" ? "Live AI" : "Rule-based reader (no live AI)"}</span> Check every field before you create the request.</p>}
      </section>
      <section><h2>2. Confirm the request</h2>
        <form className="form-sheet mt-3" onSubmit={(e) => { e.preventDefault(); void create(); }}>
          <div className="form-head"><strong>Authorization request</strong><span className="text-muted">Lumbar spine MRI</span></div>
          <div className="grid gap-4 p-3 sm:grid-cols-2">
            {text("patientAlias", "Patient alias", "Patient A. Rivera")}
            <label className="block"><span className="lab">Payer</span><select className="field" value={f.payerId} onChange={(e) => set("payerId", e.target.value)}>{PAYERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            {text("diagnosisCode", "Diagnosis code", "M54.16")}{text("procedureCode", "Procedure code", "72148")}
            {text("clinician", "Ordering clinician")}{text("serviceDate", "Service date", "", "date")}
            {text("examDate", "Exam date", "", "date")}{text("therapyDates", "Therapy note dates", "2026-05-31, 2026-06-20")}
            {text("redFlag", "Red flag recorded by a clinician", "Leave empty if none")}
            <label className="flex min-h-[44px] items-center gap-3 self-end"><input type="checkbox" className="h-6 w-6 accent-[#0B5563]" checked={f.askExpedited} onChange={(e) => set("askExpedited", e.target.checked)} />Ask a clinician to confirm expedited handling</label>
          </div>
          <div className="border-t border-line p-3"><Problem text={error} /><button className="btn btn-main" disabled={busy || !state}>{busy ? "Working…" : "Check eligibility and create"}</button></div>
        </form>
        {made && <div role="status" className="form-sheet mt-5" data-testid="created"><div className="form-head"><strong>{made.requestId} created</strong><span>Status: Draft</span></div>
          <dl className="grid gap-x-6 p-3 sm:grid-cols-[14rem_1fr] sm:gap-y-1"><dt className="text-muted">Coverage on service date</dt><dd>{made.eligibility.active ? "Active" : "Not active"} (simulated payer response)</dd><dt className="text-muted">Member and plan</dt><dd>{made.eligibility.planMatch ? "Match" : "Do not match"}</dd><dt className="text-muted">Clinician</dt><dd>{made.eligibility.inNetwork ? "In network" : "Out of network"}</dd><dt className="text-muted">Authorization</dt><dd className="font-semibold">{made.authRequired ? `Required by ${payer(f.payerId).name}` : "Not required for this procedure"}</dd></dl>
          <p className="border-t border-line p-3"><Link className="btn btn-main" href={`/app/check?id=${made.requestId}`}>Check documentation</Link></p></div>}
      </section>
    </div>
  );
}
