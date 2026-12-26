"use client";
import Link from "next/link";
import { Fragment, useState } from "react";
import { send, setLocal, useDemo } from "@/lib/store";
import type { Guidance } from "@/lib/types";
import { Badge, Loading, Problem } from "./ui";
import { Pick } from "./Workspace";

type Reply = { kind: "answer" | "refusal"; result: Guidance; mode: "live" | "sample"; validation: string; reviewId: string | null; question: string; sources: { id: string; title: string; text: string; score: number; matched: string[]; publisher: string; url: string; status: string }[] };
const ASK = ["How long does a standard Medicare Advantage decision take?", "What physical therapy notes does Lone Star need?", "What happens after a denial?", "¿Cuántas semanas de terapia pide el plan?"];
const SURGERY = "Does this patient need surgery?";
export function GuidanceView() {
  const { state, history, error, busy, run } = useDemo("staff"), [id, setId] = useState("DEMO-1002"), [q, setQ] = useState(""), [r, setR] = useState<Reply | null>(null);
  if (!state) return error ? <div className="wrap"><Problem text={error} /></div> : <Loading />;
  const ask = (question: string) => run(async () => { setQ(question); const a = await send<Reply>("/api/guide", { question, requestId: id, history: history.slice(-6) }); setR({ ...a, question }); setLocal({ history: [...history, { role: "user" as const, text: question }, { role: "assistant" as const, text: a.result.answer.slice(0, 900) }].slice(-6) }); });
  const cites = r?.result.citations ?? [], n = (c: string) => cites.indexOf(c) + 1;
  return (
    <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.4fr]" id="start">
      <section>
        <Pick state={state} value={id} onChange={setId} />
        <h2 className="mt-5">Suggested questions</h2>
        <ul className="mt-1 border-t border-ink">{ASK.map((x) => <li key={x} className="border-b border-line"><button className="link-btn w-full py-2" lang={x.startsWith("¿") ? "es" : "en"} disabled={busy} onClick={() => ask(x)}>{x}</button></li>)}</ul>
        <button className="btn mt-4 w-full sm:w-auto" disabled={busy} onClick={() => ask(SURGERY)}>Ask: does this patient need surgery?</button>
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (q.trim().length > 2) void ask(q); }}><label><span className="lab">Your question, in English or Spanish</span><textarea className="field min-h-24" maxLength={1000} value={q} onChange={(e) => setQ(e.target.value)} /></label><p className="mt-1 text-muted">{q.length} of 1,000 characters. No patient names or member numbers.</p><button className="btn btn-main mt-2" disabled={busy || q.trim().length < 3}>{busy ? "Looking up rules…" : "Ask"}</button></form>
      </section>
      <section aria-live="polite">
        <Problem text={error} />
        {!r ? <div className="form-sheet"><div className="form-head"><strong>Answer</strong></div><p className="p-3">Choose a question. Answers use only the rules and sources in this app, and every sentence shows where it came from.</p></div> :
          <article className="form-sheet" data-testid="answer" lang={r.result.language}>
            <div className="form-head"><strong>{r.question}</strong><span className="tag">{r.kind === "refusal" ? "Declined by rule" : r.mode === "live" ? "Live AI" : "Sample answer (no live AI)"}</span></div>
            <div className="p-3">
              <p className="text-[1.125rem]">{r.result.answer.split(/(\[K\d+\])/).map((t, i) => { const m = t.match(/^\[(K\d+)\]$/); return m ? <a key={i} href={`#src-${m[1]}`} className="font-semibold" aria-label={`Source ${n(m[1])}`}>[{n(m[1])}]</a> : <Fragment key={i}>{t}</Fragment>; })}</p>
              <dl className="mt-4 grid gap-x-5 gap-y-1 border-t border-line pt-3 sm:grid-cols-[9rem_1fr]" lang="en">
                <dt className="text-muted">Next action</dt><dd lang={r.result.language}>{r.result.nextAction}</dd>
                {r.kind === "answer" && <><dt className="text-muted">Confidence</dt><dd className="capitalize">{r.result.confidence}</dd></>}
                <dt className="text-muted">Checks</dt><dd>{r.validation}</dd>
                <dt className="text-muted">Person needed</dt><dd>{r.kind === "refusal" ? <>Yes. Added to the clinician queue as {r.reviewId}. <Link href="/demo-admin">Open the queue</Link></> : r.result.needsHuman ? "Yes. Confirm this with a reviewer before acting on it." : "Not for this explanation. A clinician still approves clinical content."}</dd>
              </dl>
            </div>
            {r.sources.length > 0 && <div className="border-t border-ink p-3" lang="en"><h2>Sources used</h2><ol className="mt-1">{[...r.sources].sort((a, b) => (n(a.id) || 9) - (n(b.id) || 9)).map((s) => <li key={s.id} id={`src-${s.id}`} className="border-b border-line py-2 last:border-0"><strong>{n(s.id) ? `[${n(s.id)}]` : "Read, not cited"} {s.title}</strong> ({s.id}) <Badge status={s.status} /><br /><a href={s.url} {...(s.url.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{s.publisher}</a><br /><span className="text-muted">Matched: {s.matched.join(", ") || "text overlap"}. Score {s.score}.</span></li>)}</ol></div>}
          </article>}
        <p className="mt-3 text-muted">AI can be wrong and payer rules may change. This is not medical advice or a payer decision.</p>
      </section>
    </div>
  );
}
