"use client";
import { useState } from "react";
const Y = [[200, 2, 0.05, 0.9], [1500, 15, 0.4, 4], [7000, 80, 2, 15.5], [20000, 280, 6.5, 40], [40000, 600, 14, 72]];
const m = (n: number) => `$${n.toFixed(2)}M`, c = (n: number) => n.toLocaleString("en-US");
export function Projection() {
  const [down, setDown] = useState(false), k = down ? 0.5 : 1;
  return (<div><div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Scenario"><button className={`btn ${!down ? "btn-main" : ""}`} aria-pressed={!down} onClick={() => setDown(false)}>Ambitious scenario</button><button className={`btn ${down ? "btn-main" : ""}`} aria-pressed={down} onClick={() => setDown(true)}>Downside: all volumes fall 50%</button></div>
    <table className="tbl stack text-base"><caption className="pb-2 text-left text-muted">Projection. {down ? "Volumes halved; operating cost is held at the original plan, which is the harsher assumption." : "Ambitious scenario, not a forecast of likely results."}</caption><thead><tr><th>Year</th><th className="num">Paid seats × $900</th><th className="num">Enterprise × $60,000</th><th className="num">Extra requests × $2</th><th className="num">Revenue</th><th className="num">Operating cost</th><th className="num">Result</th></tr></thead>
      <tbody>{Y.map(([s, e, r, cost], i) => { const a = s * k * 900 / 1e6, b = e * k * 60000 / 1e6, d = r * k * 2, t = a + b + d; return <tr key={i}><td data-l="Year">{i + 1}</td><td data-l="Paid seats" className="num">{c(s * k)} = {m(a)}</td><td data-l="Enterprise" className="num">{c(e * k)} = {m(b)}</td><td data-l="Extra requests" className="num">{(r * k).toFixed(3).replace(/0$/, "")}M = {m(d)}</td><td data-l="Revenue" className="num"><strong>{m(t)}</strong></td><td data-l="Cost" className="num">{m(cost)}</td><td data-l="Result" className="num">{t < cost ? "−" : ""}{m(Math.abs(t - cost))}</td></tr>; })}</tbody></table></div>);
}
