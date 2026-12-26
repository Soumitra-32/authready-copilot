"use client";
import { useDemo } from "@/lib/store";
import { Loading, Problem } from "./ui";
export function QueueView() { const { state, error } = useDemo(); if (!state) return error ? <Problem text={error} /> : <Loading />; const o = state.reviews; return o.length ? <table className="tbl stack"><thead><tr><th>Item</th><th>Request</th><th>Type</th><th>Why</th><th>State</th></tr></thead><tbody>{o.map((r) => <tr key={r.id}><td data-l="Item">{r.id}</td><td data-l="Request">{r.requestId}</td><td data-l="Type">{r.kind}</td><td data-l="Why">{r.reason}</td><td data-l="State">{r.status}</td></tr>)}</tbody></table> : <p>The queue is empty.</p>; }
