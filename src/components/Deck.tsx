"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
export function Deck({ slides, label }: { slides: { title: string; body: ReactNode }[]; label: string }) {
  const [i, setI] = useState(0), x = useRef<number | null>(null), go = (d: number) => setI((n) => Math.min(slides.length - 1, Math.max(0, n + d)));
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("input,textarea,select")) return; if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  return (
    <section aria-roledescription="carousel" aria-label={label} className="border-y border-ink" onTouchStart={(e) => { x.current = e.touches[0].clientX; }} onTouchEnd={(e) => { if (x.current === null) return; const d = e.changedTouches[0].clientX - x.current; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); x.current = null; }}>
      <div className="wrap flex min-h-[28rem] flex-col justify-center py-10" aria-live="polite"><p className="text-muted">{i + 1} of {slides.length}</p><h2 className="mt-1 max-w-[24ch] text-[clamp(1.7rem,4vw,2.9rem)] leading-[1.12] tracking-tight">{slides[i].title}</h2><div className="mt-6 text-[1.15rem] [&_p]:mt-3">{slides[i].body}</div></div>
      <div className="border-t border-line"><div className="wrap flex flex-wrap items-center gap-2 py-2"><button className="btn" onClick={() => go(-1)} disabled={i === 0}>Previous</button><button className="btn btn-main" onClick={() => go(1)} disabled={i === slides.length - 1}>Next</button><label className="ml-auto flex items-center gap-2"><span className="sr-only">Go to slide</span><select className="field max-w-[16rem]" value={i} onChange={(e) => setI(+e.target.value)}>{slides.map((s, n) => <option key={n} value={n}>{n + 1}. {s.title}</option>)}</select></label></div></div>
    </section>);
}
