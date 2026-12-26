import { GuidanceView } from "@/components/GuidanceView";
import { Head } from "@/components/ui";
export const metadata = { title: "Policy guidance" };
export default function Page() { return <><Head title="Policy guidance">Ask which rule applies. Answers show their sources, and questions that need a clinician go to one.</Head><GuidanceView /></>; }
