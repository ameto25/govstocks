import type { Metadata } from "next";
import { InvestorsView } from "@/components/views/investors-view";

export const metadata: Metadata = { title: "Famous investors", description: "13F holdings of famous investors and what they bought and sold last quarter." };

export default function Page() {
  return <InvestorsView />;
}
