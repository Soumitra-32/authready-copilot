import type { Check } from "@/lib/engine";
const P = (r: number, a: number) => `${(200 + r * Math.sin(a)).toFixed(2)} ${(200 - r * Math.cos(a)).toFixed(2)}`;
/** Readiness dial: one arc per check. A missing document is an arc that has broken away from the circle. */
export function Dial({ checks, score, risk, dark }: { checks: Check[]; score: number; risk: string; dark?: boolean }) {
  const n = checks.length, step = (Math.PI * 2) / n, bad = checks.filter((c) => c.state === "missing").length;
  const col = (s: Check["state"]) => (s === "missing" ? (dark ? "#FF8A75" : "#A8201A") : s === "warning" ? "#E0A030" : s === "met" ? (dark ? "#D3EC6A" : "#0B5563") : "#7CCFC4");
  return (
    <svg viewBox="-14 -14 428 428" className="block h-auto w-full" role="img" aria-label={`Readiness ${score} of 100, risk ${risk}. ${n - bad} of ${n} checks clear, ${bad} missing.`}>
      <circle cx="200" cy="200" r="132" fill={dark ? "#073F4A" : "#D9EDF1"} />
      {checks.map((c, i) => { const a = i * step + 0.045, b = (i + 1) * step - 0.045, m = (a + b) / 2, out = c.state === "missing" ? 20 : 0; return <path key={c.ruleId} d={`M${P(168, a)}A168 168 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(168, b)}`} fill="none" stroke={col(c.state)} strokeWidth="34" pathLength={1} className="arc transition-all duration-500 ease-out" style={{ animationDelay: `${i * 70}ms`, transform: `translate(${(out * Math.sin(m)).toFixed(2)}px, ${(-out * Math.cos(m)).toFixed(2)}px)` }}><title>{`${c.label}: ${c.state}`}</title></path>; })}
      <text key={score} className="score-pop" x="200" y="218" textAnchor="middle" fontSize="108" fontWeight="600" fill={dark ? "#fff" : "#16211F"} data-testid="dial">{score}</text>
      <text x="200" y="256" textAnchor="middle" fontSize="23" fill={dark ? "#D9EDF1" : "#4A5A57"}>ready of 100</text>
    </svg>);
}
export function Ring({ score, risk }: { score: number | null; risk: string | null }) {
  const L = 2 * Math.PI * 19;
  return <span className="relative inline-grid h-12 w-12 shrink-0 place-items-center"><svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="24" cy="24" r="19" fill="none" stroke="#CFE3E6" strokeWidth="6" strokeDasharray={score === null ? "3 4" : undefined} />{score !== null && <circle cx="24" cy="24" r="19" fill="none" stroke={risk === "High" ? "#A8201A" : "#0B5563"} strokeWidth="6" className="ring-in" strokeDasharray={`${((L * score) / 100).toFixed(1)} ${L.toFixed(1)}`} />}</svg><strong className="relative">{score ?? <span className="sr-only">Not checked</span>}</strong></span>;
}
