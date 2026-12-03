import type { Metadata } from "next";
import { InsidersView } from "@/components/views/insiders-view";

export const metadata: Metadata = { title: "Company insiders", description: "Latest insider trades reported on SEC Form 4." };

export default function Page() {
  return <InsidersView />;
}
