import Link from "next/link";
import { HeroCheck } from "@/components/HeroCheck";
import { evaluate } from "@/lib/engine";
import { seed, therapyNotes } from "@/lib/seed";
export const dynamic = "force-dynamic";
export default function Page() {
  const s = seed("SB-landing"), q = s.requests.find((r) => r.id === "DEMO-1002")!, before = evaluate(q, s.evidence, s.requests), after = evaluate(q, [...s.evidence, ...therapyNotes(q.id, q.patientAlias, Date.now())], s.requests);
  return (<>
    <section className="overflow-hidden bg-petrol text-white"><div className="wrap grid items-center gap-x-10 gap-y-8 py-9 lg:grid-cols-[1fr_1.55fr] lg:py-14">
      <div><h1 className="max-w-[15ch] text-[clamp(2rem,4.6vw,3.2rem)]">Find the missing note before the insurer does.</h1>
        <p className="mt-4 text-[1.15rem]">AuthReady helps prior authorization staff at small orthopedic clinics to send complete, evidence-backed insurance requests the first time, with fewer preventable denials and less paperwork.</p>
        <ul className="mt-6 max-w-md border-t border-aqua">{[["/demo-user", "Try the user demo", "5 steps as clinic staff"], ["/demo-admin", "Try the admin demo", "Review as a clinician"], ["/features", "See all features", "9 claims you can test"]].map(([h, t, d]) => <li key={h} className="border-b border-aqua/50"><Link href={h} className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-4 text-white no-underline hover:text-lime"><span className="font-semibold text-lime underline">{t}</span><span>{d}</span></Link></li>)}</ul></div>
      <HeroCheck before={before} after={after} />
    </div></section>
    <section><div className="wrap grid gap-x-12 gap-y-4 py-10 lg:grid-cols-[1fr_2fr]"><h2 className="text-[1.6rem]">Where requests go wrong</h2>
      <table className="tbl stack"><thead><tr><th>What staff run into</th><th>What AuthReady does</th></tr></thead><tbody>{[["They cannot see which payer rule applies", "Shows the rule, its source and whether that source was checked"], ["They send requests with evidence missing", "Checks the file against the rule and names the exact document to add"], ["They lose track of decision deadlines", "Runs a decision clock for each request and drafts the escalation"], ["Denials arrive without a clear next step", "Drafts an appeal from chart evidence for a clinician to approve"]].map(([a, b]) => <tr key={a}><td data-l="Problem">{a}</td><td data-l="AuthReady">{b}</td></tr>)}</tbody></table></div></section>
    <section className="bg-lime"><div className="wrap grid gap-8 py-10 md:grid-cols-2"><div><h2>In English</h2><p className="mt-2 text-[1.2rem]">Know what the payer needs, fix what is missing, and never lose a deadline.</p></div><div lang="es"><h2>En español</h2><p className="mt-2 text-[1.2rem]">Sepa qué pide la aseguradora, corrija lo que falta y no pierda ningún plazo.</p></div></div></section>
    <section className="wrap py-10"><h2>What this demo is</h2><p className="mt-2">Every patient, payer and policy here is made up. Payer responses are simulated and no request leaves the app. A person approves all clinical content. The launch plan is in the <Link href="/presentation#launch">presentation</Link>.</p><Link href="/demo-user" className="btn btn-main mt-5">Open the working demo</Link></section></>);
}
