"use client";
import Link from "next/link";
import { useState } from "react";
import { Clock, Loading, Problem, Risk } from "./ui";
import { Ring } from "./Dial";
import { evalIn, nextAction } from "@/lib/engine";
import { payer } from "@/data/rules";
import { useDemo } from "@/lib/store";
import type { AuthRequest } from "@/lib/types";

const link = (q: AuthRequest): [string, string] => ["Submitted", "More information requested", "Ready to submit", "Approved", "Appeal"].includes(q.status) ? [`/app/tracking?id=${q.id}`, "Track"] : q.status === "Denied" ? [`/app/letter?id=${q.id}`, "Draft appeal"] : [`/app/check?id=${q.id}`, "Check"];
const GROUPS = { "All": () => true, "Needs you": (q: AuthRequest) => ["Draft", "Checked", "Needs correction", "Ready to submit", "More information requested", "Denied"].includes(q.status), "With clinician": (q: AuthRequest) => q.status === "Clinician review", "With payer": (q: AuthRequest) => ["Submitted", "Appeal"].includes(q.status) };
export function Dashboard() {
  const { state, error } = useDemo("staff"), [g, setG] = useState<keyof typeof GROUPS>("All");
  if (!state) return error ? <div className="wrap"><Problem text={error} /></div> : <Loading what="Loading 12 sample requests" />;
  const rows = state.requests.filter(GROUPS[g]);
  return (
    <div className="wrap">
      <Problem text={error} />
      <div className="mb-6 flex flex-wrap items-center gap-3" role="group" aria-label="Filter requests">{Object.keys(GROUPS).map((k) => <button key={k} className={`grid h-[8.25rem] w-[8.25rem] cursor-pointer place-content-center transition duration-200 hover:-translate-y-1 active:scale-95 rounded-full border-4 text-center leading-tight ${g === k ? "border-petrol bg-petrol text-white" : `border-transparent hover:border-petrol ${k === "Needs you" ? "bg-lime" : k === "With payer" ? "bg-aqua" : "bg-sky"}`}`} aria-pressed={g === k} onClick={() => setG(k as keyof typeof GROUPS)}><strong className="text-[2.1rem] leading-none">{state.requests.filter(GROUPS[k as keyof typeof GROUPS]).length}</strong><span className="mt-1">{k}</span></button>)}<Link className="btn sm:ml-auto" href="/app/new">New request</Link></div>
      {rows.length === 0 ? <p className="border border-line p-4">No requests in this group. Choose “All” to see every request.</p> : (
        <table className="tbl stack"><caption className="sr-only">Sample requests</caption><thead><tr><th>Request</th><th>Patient and payer</th><th>Status</th><th>Readiness</th><th>Risk</th><th className="w-44">Decision clock</th><th>Next action</th></tr></thead>
          <tbody>{rows.map((q) => { const e = evalIn(state, q.id), [href, l] = link(q); return (
            <tr key={q.id}><td data-l="Request"><Link href={href} className="inline-block py-2.5 font-semibold whitespace-nowrap -my-2.5">{q.id}</Link></td><td data-l="Patient"><span>{q.patientAlias}<br /><span className="text-muted">{payer(q.payerId).name}</span></span></td><td data-l="Status">{q.status}</td><td data-l="Readiness"><Ring score={q.readinessScore} risk={q.denialRisk} /></td><td data-l="Risk"><Risk level={q.denialRisk} /></td><td data-l="Clock"><Clock q={q} compact /></td><td data-l="Next"><span>{nextAction(q, e)} <Link href={href}>{l}</Link></span></td></tr>); })}</tbody></table>)}
    </div>
  );
}
