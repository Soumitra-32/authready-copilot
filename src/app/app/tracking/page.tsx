import { TrackingView } from "@/components/TrackingView";
import { Head } from "@/components/ui";
export const metadata = { title: "Deadline tracking" };
export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) { const { id } = await searchParams; return <><Head title="Deadline tracking">Each submitted request has a decision clock. Late ones can be escalated.</Head><TrackingView initial={typeof id === "string" ? id : "DEMO-1003"} /></>; }
