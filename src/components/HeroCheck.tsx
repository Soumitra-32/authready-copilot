"use client";
import Link from "next/link";
import { useState } from "react";
import type { Evaluation } from "@/lib/engine";
import { Checklist } from "./ui";
export function HeroCheck({ before, after }: { before: Evaluation; after: Evaluation }) {
  const [fixed, setFixed] = useState(false), e = fixed ? after : before;
  return (<div><Checklist title="DEMO-1002, lumbar MRI" meta={<span aria-live="polite">Readiness <strong className="text-ink">{e.readinessScore}</strong>, risk <strong className={e.denialRisk === "High" ? "text-red" : "text-ink"}>{e.denialRisk}</strong></span>} checks={e.checks} only={["R6-ACTIVE", "R3-CODES", "R3-EXAM", "R3-THERAPY"]} />
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1"><button className="btn" onClick={() => setFixed(!fixed)}>{fixed ? "Show it before the fix" : "Attach the missing notes"}</button><Link href="/app/check?id=DEMO-1002" className="flex min-h-[44px] items-center">Run this check yourself</Link></div></div>);
}
