import Link from "next/link";
export default function NotFound() { return <div className="wrap py-12"><h1>This page does not exist</h1><p className="mt-3">Check the address, or go to the <Link href="/app">worklist</Link> or the <Link href="/features">feature list</Link>.</p></div>; }
