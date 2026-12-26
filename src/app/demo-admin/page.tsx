import { AdminDemo } from "@/components/AdminDemo";
import { Head } from "@/components/ui";
export const metadata = { title: "Admin demo" };
export default function Page() { return (<><Head title="Review as a clinician">Nothing clinical goes to a payer until a person approves it and writes down why.</Head><div className="wrap" id="start"><AdminDemo /></div></>); }
