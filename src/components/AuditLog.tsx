"use client";
import { useState } from "react";
import { useDemo } from "@/lib/store";
import type { AuditEvent } from "@/lib/types";
import { Loading, Problem } from "./ui";
export function AuditLog({ limit, filters = true }: { limit?: number; filters?: boolean }) {
  const { state, error } = useDemo(), [f, setF] = useState("all");
  if (!state) return error ? <Problem text={error} /> : <Loading what="Loading the log" />;
  const T: Record<string, (a: AuditEvent) => boolean> = { all: () => true, ai: (a) => a.aiMode !== "none", human: (a) => a.action.startsWith("review."), refused: (a) => /denied|rejected|refused/.test(a.action) }, L: Record<string, string> = { all: "Everything", ai: "AI decisions", human: "Human decisions", refused: "Refused or blocked" };
  const rows = state.audit.filter(T[f]).slice(0, limit);
  return (<div>
    {filters && <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter log">{Object.keys(T).map((k) => <button key={k} className={`btn ${f === k ? "btn-main" : ""}`} aria-pressed={f === k} onClick={() => setF(k)}>{L[k]} ({state.audit.filter(T[k]).length})</button>)}</div>}
    {rows.length === 0 ? <p className="border border-line p-4">Nothing here yet. Use the worklist, guidance or the admin demo and the entry will appear.</p> :
      <table className="tbl stack" data-testid="audit"><thead><tr><th>Time</th><th>Role</th><th>Action</th><th>Record</th><th>Outcome</th><th>AI</th><th>Rules or entries</th></tr></thead><tbody>{rows.map((a) => <tr key={a.id}><td data-l="Time">{new Date(a.time).toLocaleTimeString("en-US")}</td><td data-l="Role">{a.actorRole}</td><td data-l="Action">{a.action}</td><td data-l="Record">{a.entityId}</td><td data-l="Outcome">{a.outcome}</td><td data-l="AI">{a.aiMode === "none" ? "None" : <span>{a.agent}, {a.aiMode}{a.fallback ? " (fallback)" : ""}, {a.confidence}, checks: {a.validation}</span>}</td><td data-l="Rules">{a.ruleIds.join(", ") || "None"}</td></tr>)}</tbody></table>}
  </div>);
}
