import Link from "next/link";
import { Head } from "@/components/ui";
import { FEATURES } from "@/data/features";
import { RESULTS, claimStatus, stamp } from "@/data/results";
export const metadata = { title: "Features" };
export default function Page() {
  return (<><Head title="Nine features you can test">No login. Each link opens where the action starts. Status comes from the test run of {stamp(RESULTS.runAt)} against {RESULTS.target ?? "no target"}.</Head>
    <ol className="wrap">{FEATURES.map((f) => { const s = claimStatus(f.id); return (
      <li key={f.id} className="grid gap-x-6 gap-y-3 border-t border-ink py-5 lg:grid-cols-[5rem_minmax(0,1fr)_12rem]"><strong className={`grid h-16 w-16 place-items-center rounded-full text-[1.3rem] ${["bg-lime", "bg-aqua", "bg-sky"][(+f.id[1] - 1) % 3]}`}>{f.id}</strong>
        <div><h2>{f.name}</h2><dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_1fr]"><dt className="text-muted">Problem solved</dt><dd>{f.cause}</dd><dt className="text-muted">Where</dt><dd><code>{f.where}</code></dd><dt className="text-muted">Do</dt><dd>{f.act}</dd><dt className="text-muted">Expected result</dt><dd>{f.see}</dd></dl></div>
        <div className="flex flex-wrap items-center gap-4 lg:flex-col lg:items-stretch"><Link className="btn btn-main" href={f.href}>Open and test</Link><p data-testid={`status-${f.id}`} className={s === "Passed" ? "font-semibold text-petrol" : s === "Failed" ? "font-semibold text-red" : "text-muted"}>{s}</p></div></li>); })}</ol></>);
}
