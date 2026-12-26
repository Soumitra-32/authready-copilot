import type { ReactNode } from "react";
import type { AuthRequest } from "@/lib/types";
import type { Check, Evaluation } from "@/lib/engine";
import { Dial } from "./Dial";
import { rule } from "@/data/rules";
import { source } from "@/data/sources";

export const day = (iso: string | null, es = false) => (iso ? new Date(iso).toLocaleDateString(es ? "es-US" : "en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "None");
export function Head({ title, children }: { title: string; children?: ReactNode }) { return <div className="relative mb-8 overflow-hidden bg-sky"><svg viewBox="0 0 420 200" aria-hidden className="absolute right-0 top-0 hidden h-full md:block"><circle className="disc" cx="330" cy="150" r="130" fill="#7CCFC4" /><circle className="disc" style={{ animationDelay: "120ms" }} cx="205" cy="38" r="54" fill="#D3EC6A" /><circle className="disc" style={{ animationDelay: "220ms" }} cx="330" cy="150" r="66" fill="#0B5563" /></svg><div className="wrap relative pt-9 pb-8"><h1>{title}</h1>{children && <p className="mt-2 max-w-[56ch] text-ink">{children}</p>}</div></div>; }
export function Problem({ text }: { text: string | null }) { return text ? <p role="alert" className="my-3 border-l-4 border-red bg-redwash p-3">{text}</p> : null; }
export function Loading({ what = "Loading the demo" }: { what?: string }) { return <p role="status" className="wrap py-10 text-muted">{what}…</p>; }
export function Badge({ status }: { status: string }) {
  const t = status.startsWith("needs") ? "Needs verification" : status === "verified" ? "Verified at source" : status.startsWith("fictional") ? "Fictional demo policy" : "Product rule";
  return <span className={`tag ${status.startsWith("needs") ? "text-amber" : status === "verified" ? "text-petrol" : "text-muted"}`}>{t}</span>;
}
export function Risk({ level }: { level: string | null }) { return level ? <span className={level === "High" ? "font-semibold text-red" : level === "Medium" ? "font-semibold" : ""}>{level}</span> : <span className="text-muted">Not checked</span>; }

/** Signature element 1: the decision clock. Filled part is elapsed time, the notch is the due date. */
export function Clock({ q, compact }: { q: Pick<AuthRequest, "submittedAt" | "dueAt" | "status">; compact?: boolean }) {
  if (!q.submittedAt || !q.dueAt) return <span className="text-muted">Clock starts at submission</span>;
  const now = Date.now(), a = Date.parse(q.submittedAt), b = Date.parse(q.dueAt), open = q.status === "Submitted";
  if (!open) return <span className="text-muted">{q.status === "More information requested" ? "Pending: payer asked for more" : "Decision received"}</span>;
  const late = now > b, end = late ? now : b, pct = (x: number) => ((x - a) / (end - a)) * 100, d = Math.abs(b - now) / 86400000, n = d < 1 ? `${Math.max(1, Math.round(d * 24))} h` : `${Math.floor(d)} d`;
  return (
    <div className="min-w-0" suppressHydrationWarning>
      <div className={`font-semibold ${late || d < 1.5 ? "text-amber" : ""}`}>{late ? `Overdue by ${n}` : `${n} left`}</div>
      <div className="relative my-1 h-3 border border-ink" role="img" aria-label={late ? `Overdue by ${n}` : `${n} left`}>
        <div className={`bar-in absolute inset-y-0 left-0 ${late || d < 1.5 ? "bg-[#e0a030]" : "bg-petrol"}`} style={{ width: `${Math.min(100, pct(now))}%` }} />
        <div className="absolute -top-1 -bottom-1 w-[2px] bg-ink" style={{ left: `calc(${pct(b)}% - 1px)` }} />
      </div>
      {!compact && <div className="flex justify-between gap-3 text-muted"><span>Sent {day(q.submittedAt)}</span><span>Due {day(q.dueAt)}</span></div>}
    </div>
  );
}

const MARK: Record<Check["state"], [string, string]> = { met: ["✓", "Met"], missing: ["✕", "Blocker"], warning: ["!", "Warning"], waived: ["–", "Waived"], info: ["i", "Note"] };
/** Signature element 2: the evidence checklist, set like a paper authorization form. */
export function Checklist({ checks, title, meta, action, only }: { checks: Check[]; title: string; meta?: ReactNode; action?: (c: Check) => ReactNode; only?: string[] }) {
  return (
    <section className="form-sheet" aria-label={title}>
      <div className="form-head"><strong>{title}</strong>{meta && <span className="text-muted">{meta}</span>}</div>
      <ol>{checks.filter((c) => !only || only.includes(c.ruleId)).map((c) => {
        const r = rule(c.ruleId), s = source(r.sourceId), bad = c.state === "missing";
        return (
          <li key={c.ruleId} className={`row-in transition-colors duration-500 grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-b border-line px-3 py-2.5 last:border-b-0 ${bad ? "bg-redwash" : ""}`}>
            <span aria-hidden className={`mt-0.5 grid h-6 w-6 place-items-center border font-semibold leading-none ${bad ? "border-red bg-red text-white" : c.state === "met" ? "border-ink" : "border-muted text-muted"}`}>{MARK[c.state][0]}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap justify-between gap-x-4"><span className="font-semibold">{c.label}</span><span className={bad ? "font-semibold text-red" : "text-muted"}>{MARK[c.state][1]}</span></div>
              <p>{c.detail}</p>
              {(bad || c.state === "warning") && <div className="mt-1.5 border-l-2 border-ink pl-3"><p><strong>Fix:</strong> {r.nextAction}</p><p className="text-muted">Rule {r.id}: {r.textEn} Source: {s.title}. <Badge status={r.verificationStatus} /></p>{action?.(c)}</div>}
            </div>
          </li>);
      })}</ol>
    </section>
  );
}
export function Score({ e }: { e: Pick<Evaluation, "readinessScore" | "denialRisk" | "checks"> }) {
  return (
    <div><div className="mx-auto max-w-[18rem] pb-4"><Dial checks={e.checks} score={e.readinessScore} risk={e.denialRisk} /></div><dl className="grid grid-cols-2 border border-ink">
      <div className="border-r border-ink p-3"><dt className="text-muted">Readiness</dt><dd className="text-[2rem] font-semibold leading-tight" data-testid="readiness">{e.readinessScore}<span className="text-base font-normal text-muted"> of 100</span></dd></div>
      <div className="p-3"><dt className="text-muted">Denial risk</dt><dd className={`text-[2rem] font-semibold leading-tight ${e.denialRisk === "High" ? "text-red" : ""}`} data-testid="risk">{e.denialRisk}</dd></div>
      </dl><p className="mt-2 text-muted">Rule-based risk, not a statistical prediction. 100 minus 25 per blocker and 10 per warning. Each arc is one check; a broken-off arc is a blocker.</p></div>
  );
}
