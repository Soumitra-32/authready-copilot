"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Role, Sandbox, Signed } from "./types";

type Msg = { role: "user" | "assistant"; text: string };
type Local = { signed: Signed | null; history: Msg[]; tour: number | null };
const KEY = "authready.demo.v1", EMPTY: Local = { signed: null, history: [], tour: null };
let cur: Local = EMPTY, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const j = JSON.parse(localStorage.getItem(KEY) ?? "null") as Local | null;
    if (j?.signed && Date.now() - Date.parse(j.signed.state.createdAt) < 7 * 86400000) cur = { ...EMPTY, ...j };
    else if (j) localStorage.removeItem(KEY);
  } catch { localStorage.removeItem(KEY); }
}
export function setLocal(p: Partial<Local>) {
  cur = { ...cur, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* storage may be blocked; the demo still works in memory */ }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const snap = () => { load(); return cur; };
export const useLocal = () => useSyncExternalStore(subscribe, snap, () => EMPTY);

export class ApiError extends Error { constructor(m: string, public status: number, public code: string) { super(m); } }
type Json = Record<string, unknown>;
let inFlight = 0;
/** Drives the progress line at the top of the page while the server is working. */
const working = (d: number) => { inFlight += d; document.documentElement.toggleAttribute("data-working", inFlight > 0); };
export async function post<T = Json>(url: string, data: Json = {}): Promise<T> {
  working(1);
  try { return await postNow<T>(url, data); } finally { working(-1); }
}
async function postNow<T>(url: string, data: Json): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }); } catch { throw new ApiError("No connection to the server. Check your network and try again.", 0, "offline"); }
  const j = (await r.json().catch(() => ({ error: "The server sent an unreadable answer." }))) as Json;
  if (j.signed) setLocal({ signed: j.signed as Signed });
  if (!r.ok) throw new ApiError(String(j.error ?? "Request failed"), r.status, String(j.code ?? ""));
  return j as T;
}
let sandboxing: Promise<Signed> | null = null;
export async function ensureSandbox(): Promise<Signed> {
  load();
  if (cur.signed) return cur.signed;
  sandboxing ??= post<Json>("/api/sandbox").then((j) => { const s = j as unknown as Signed; setLocal({ signed: s }); return s; }).finally(() => { sandboxing = null; });
  return sandboxing;
}
export const startRole = (role: "staff" | "clinician-admin") => post<{ role: Role; expiresAt: number }>("/api/session", { role });
/** Posts the signed sandbox with a request. Staff sessions restart by themselves; admin sessions do not. */
export async function send<T = Json>(url: string, data: Json, role: "staff" | "clinician-admin" = "staff"): Promise<T> {
  const go = async () => post<T>(url, { ...data, signed: await ensureSandbox() });
  try { return await go(); } catch (e) {
    if (e instanceof ApiError && role === "staff" && (e.code === "no_session" || e.code === "forbidden")) { await startRole("staff"); return go(); }
    if (e instanceof ApiError && (e.code === "bad_signature" || e.code === "expired_state")) { await resetDemo(); throw new ApiError("The saved demo could not be used, so it was reset. Try again.", 409, "reset"); }
    throw e;
  }
}
export async function resetDemo() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  cur = EMPTY; await ensureSandbox();
}
export function useDemo(role?: "staff") {
  const l = useLocal(), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => { let on = true; Promise.all([ensureSandbox(), role ? startRole(role) : null]).then(() => on && setReady(true), (e) => on && setError(e.message)); return () => { on = false; }; }, [role]);
  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | null> => { setBusy(true); setError(null); try { return await fn(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); return null; } finally { setBusy(false); } }, []);
  return { state: (l.signed?.state ?? null) as Sandbox | null, history: l.history, error, setError, busy, ready, run };
}
