import { TourStart } from "@/components/TourStart";
import { Head } from "@/components/ui";
import { FEATURES } from "@/data/features";
export const metadata = { title: "User demo" };
export default function Page() { return (<><Head title="Work a request as clinic staff">One click loads a sample coordinator with 12 synthetic requests. Five short steps follow, and you can skip at any time.</Head><div className="wrap"><TourStart /><ol className="mt-8 max-w-3xl border-t border-ink">{FEATURES.slice(0, 5).map((f, i) => <li key={f.id} className="grid grid-cols-[4.5rem_1fr] items-center border-b border-line py-3"><strong className="grid h-14 w-14 place-items-center rounded-full bg-lime text-[1.3rem]">{i + 1}</strong><div><h2>{f.name}</h2><p>{f.act}.</p></div></li>)}</ol><p className="mt-4 text-muted">Starting the tour resets any earlier demo changes in this browser.</p></div></>); }
