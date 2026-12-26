import Link from "next/link";
import { Dashboard } from "@/components/Dashboard";
import { Head } from "@/components/ui";
export const metadata = { title: "Worklist" };
const T = [["/app/new", "New request", "Read a chart note, check eligibility, create a draft"], ["/app/check", "Check", "Find missing evidence before the payer does"], ["/app/guidance", "Guidance", "Ask which rule applies and see the source"], ["/app/tracking", "Tracking", "Watch decision clocks and escalate late ones"], ["/app/letter", "Letter", "Draft an appeal from chart evidence"], ["/app/patient", "Patient update", "Plain status in English or Spanish"]];
export default function Page() {
  return (<>
    <Head title="Lumbar MRI requests">Twelve synthetic requests across four fictional payers. Work from the top, or filter to what needs you.</Head>
    <Dashboard />
    <section className="wrap mt-10 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
      <div><h2>Targets</h2><table className="tbl mt-2"><thead><tr><th>Measure</th><th className="num">Today</th><th className="num">Target</th></tr></thead><tbody><tr><td>Complete first submissions</td><td className="num">70%</td><td className="num">95%</td></tr><tr><td>Preparation time per request</td><td className="num">35 min</td><td className="num">10 min</td></tr></tbody></table><p className="mt-2 text-muted">Target; baseline is an assumption. Neither figure has been measured in a clinic.</p></div>
      <div><h2>Tools</h2><ul className="mt-2 border-t border-ink">{T.map(([h, n, d]) => <li key={h} className="border-b border-line"><Link href={h} className="grid min-h-[44px] items-center gap-x-4 py-2 no-underline sm:grid-cols-[10rem_1fr]"><span className="font-semibold underline">{n}</span><span className="text-ink">{d}</span></Link></li>)}</ul></div>
    </section></>);
}
