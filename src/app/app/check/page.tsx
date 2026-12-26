import { CheckView } from "@/components/CheckView";
import { Head } from "@/components/ui";
export const metadata = { title: "Documentation check" };
export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) { const { id } = await searchParams; return <><Head title="Documentation check">See what the payer will find missing, which rule asks for it, and how to fix it.</Head><CheckView initial={typeof id === "string" ? id : "DEMO-1002"} /></>; }
