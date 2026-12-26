"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV = [["/app", "Worklist"], ["/features", "Features"], ["/demo-user", "User demo"], ["/demo-admin", "Admin demo"], ["/audit", "Audit"], ["/security", "Security"]];
const MORE = [["/admin", "Admin overview"], ["/data", "Data"], ["/architecture", "Architecture"], ["/presentation", "Presentation"], ["/pitchdeck", "Pitch deck"]];
const APP = [["/app", "All requests"], ["/app/new", "New request"], ["/app/check", "Check"], ["/app/guidance", "Guidance"], ["/app/tracking", "Tracking"], ["/app/letter", "Letter"], ["/app/patient", "Patient update"]];

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const item = ([href, label]: string[]) => {
    const on = href === "/app" ? path.startsWith("/app") : path === href;
    return <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined}
      className={`flex min-h-[44px] items-center no-underline ${on ? "font-semibold text-ink shadow-[inset_0_-3px_0_var(--color-petrol)]" : ""}`}>{label}</Link>;
  };
  return (
    <header className="border-b border-ink">
      <div className="bg-petrol text-white"><div className="wrap py-1">Demo with synthetic data. Never enter real patient information.</div></div>
      <div className="wrap flex items-center justify-between gap-6">
        <Link href="/" className="flex min-h-[52px] items-center text-[1.2rem] font-semibold text-ink no-underline">AuthReady</Link>
        <nav aria-label="Main" className="hidden flex-wrap gap-x-5 lg:flex">{NAV.map(item)}
          <details className="relative" key={path}>
            <summary className="flex min-h-[44px] cursor-pointer items-center text-petrol">More</summary>
            <div className="absolute right-0 z-20 w-52 border border-ink bg-white px-4 py-2">{MORE.map(item)}</div>
          </details>
        </nav>
        <button className="btn lg:hidden" aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(!open)}>{open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}Menu</button>
      </div>
      {open && <nav id="mnav" aria-label="Mobile" className="wrap grid grid-cols-2 gap-x-6 border-t border-line py-2 lg:hidden">{[...NAV, ...MORE].map(item)}</nav>}
      {path.startsWith("/app") && (
        <nav aria-label="Workspace" className="border-t border-line bg-wash"><div className="wrap flex flex-wrap gap-x-5">
          {APP.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className={`flex min-h-[44px] items-center no-underline ${path === h ? "font-semibold text-ink underline" : ""}`}>{l}</Link>)}
        </div></nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-ink"><div className="wrap grid gap-3 py-6 text-muted md:grid-cols-2">
      <p>AuthReady is a demonstration. It gives no medical advice and makes no payer decisions. AI output can be wrong and payer rules may change. All patients, payers and policies are fictional. Not HIPAA compliant or certified.</p>
      <p className="flex flex-wrap gap-x-5 md:justify-end">{[...NAV, ...MORE].map(([h, l]) => <Link key={h} href={h} className="flex min-h-[44px] items-center">{l}</Link>)}</p>
    </div></footer>
  );
}
