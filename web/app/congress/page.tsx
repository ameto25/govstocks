import type { Metadata } from "next";
import { CongressView } from "@/components/views/congress-view";

export const metadata: Metadata = {
  title: "Congress trades",
  description: "Every stock trade disclosed this year by members of the U.S. House under the STOCK Act.",
};

export default function Page() {
  return <CongressView />;
}
