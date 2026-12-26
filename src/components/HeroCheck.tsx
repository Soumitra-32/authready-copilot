"use client";
import Link from "next/link";
import { useState } from "react";
import type { Evaluation } from "@/lib/engine";
import { Dial } from "./Dial";
import { rule } from "@/data/rules";
export function HeroCheck({ before, after }: { before: Evaluation; after: Evaluation }) {
  const [fixed, setFixed] = useState(false), e = fixed ? after : before, r = rule("R3-THERAPY"), c = e.checks.find((x) => x.ruleId === r.id)!;
  return (<div className="grid items-center gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
    <div className="mx-auto w-full max-w-[25rem]"><Dial checks={e.checks} score={e.readinessScore} risk={e.denialRisk} dark /></div>
    <div className="bg-white p-4 text-ink" aria-live="polite"><p className="text-muted">DEMO-1002, lumbar MRI</p><h2 className="mt-1">{c.label}</h2><p className={`font-semibold ${fixed ? "text-petrol" : "text-red"}`}>{fixed ? "Met" : "Blocker"}. Risk {e.denialRisk}</p><p className="mt-2">{c.detail}.</p>{!fixed && <p className="mt-2"><strong>Fix:</strong> {r.nextAction}</p>}<p className="mt-2 text-muted">Source: fictional demo policy</p>
      <button className="btn btn-main mt-3 w-full" onClick={() => setFixed(!fixed)}>{fixed ? "Show it before the fix" : "Attach the missing notes"}</button><Link href="/app/check?id=DEMO-1002" className="mt-1 flex min-h-[44px] items-center">Run this check yourself</Link></div></div>);
}
