import type { Metadata } from "next";
import { LeadersView } from "@/components/views/leaders-view";

export const metadata: Metadata = { title: "Leaders", description: "Most active members of Congress, most bought stocks, biggest insider buys and new fund positions this year." };

export default function Page() {
  return <LeadersView />;
}
