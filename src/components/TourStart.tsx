"use client";
import { useRouter } from "next/navigation";
import { startRole, resetDemo, setLocal, useDemo } from "@/lib/store";
import { FEATURES } from "@/data/features";
import { Problem } from "./ui";
export function TourStart() {
  const r = useRouter(), { run, busy, error } = useDemo();
  return <div className="flex flex-wrap items-center gap-3"><button className="btn btn-main" disabled={busy} onClick={() => run(async () => { await resetDemo(); await startRole("staff"); setLocal({ tour: 0 }); r.push(FEATURES[0].href); })}>{busy ? "Loading sample user…" : "Load sample user and start the tour"}</button><button className="btn" onClick={() => { setLocal({ tour: null }); r.push("/app"); }}>Skip to the worklist</button><Problem text={error} /></div>;
}
