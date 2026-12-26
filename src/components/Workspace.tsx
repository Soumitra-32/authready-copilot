"use client";
import Link from "next/link";
import { useState } from "react";
import { FEATURES } from "@/data/features";
import { resetDemo, setLocal, useLocal } from "@/lib/store";
import type { Sandbox } from "@/lib/types";

export function Workspace({ children }: { children: React.ReactNode }) {
  const { tour } = useLocal(), [msg, setMsg] = useState("");
  const f = tour !== null ? FEATURES[tour] : null;
  return (
    <>
      {f && <aside aria-label="Tour" className="border-b border-ink bg-petrol text-white"><div className="wrap flex flex-wrap items-center gap-x-5 gap-y-2 py-2">
        <p className="min-w-0 flex-1 basis-72"><strong>Step {tour! + 1} of 5: {f.name}.</strong> {f.act}.</p>
        <div className="flex flex-wrap gap-2">
          {tour! > 0 && <Link className="btn" href={FEATURES[tour! - 1].href} onClick={() => setLocal({ tour: tour! - 1 })}>Back</Link>}
          {tour! < 4 ? <Link className="btn" href={FEATURES[tour! + 1].href} onClick={() => setLocal({ tour: tour! + 1 })}>Next step</Link> : <Link className="btn" href="/features" onClick={() => setLocal({ tour: null })}>Finish</Link>}
          <button className="btn" onClick={() => setLocal({ tour: null })}>Skip tour</button>
        </div></div></aside>}
      {children}
      <div className="wrap mt-10 flex flex-wrap items-center gap-x-5 border-t border-line pt-3">
        <button className="btn" onClick={async () => { try { await resetDemo(); setMsg("Demo reset. Your changes and messages were deleted from this browser."); } catch { setMsg("The demo could not be reset. Check your connection."); } }}>Reset my demo</button>
        <p role="status" className="py-2 text-muted">{msg || "Your changes stay in this browser for up to 7 days."}</p>
      </div>
    </>
  );
}
export function Pick({ state, value, onChange, filter }: { state: Sandbox; value: string; onChange: (id: string) => void; filter?: (s: string) => boolean }) {
  return <label className="block max-w-md"><span className="lab">Request</span><select className="field" value={value} onChange={(e) => onChange(e.target.value)}>{state.requests.filter((q) => !filter || filter(q.status)).map((q) => <option key={q.id} value={q.id}>{q.id}, {q.patientAlias}, {q.status}</option>)}</select></label>;
}
