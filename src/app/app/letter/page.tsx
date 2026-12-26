import { LetterView } from "@/components/LetterView";
import { Head } from "@/components/ui";
export const metadata = { title: "Payer letter" };
export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) { const { id } = await searchParams; return <><Head title="Payer letter">Draft an appeal that answers the stated reason and points to chart evidence.</Head><LetterView initial={typeof id === "string" ? id : "DEMO-1004"} /></>; }
