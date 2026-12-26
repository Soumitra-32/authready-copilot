"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <div className="wrap py-12"><h1>This page could not load</h1><p className="mt-3">Your demo data is still in this browser.</p><button className="btn btn-main mt-4" onClick={reset}>Try again</button></div>; }
