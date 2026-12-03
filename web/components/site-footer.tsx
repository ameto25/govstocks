import Link from "next/link";
import { SITE_NAME } from "@/lib/paths";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-xs text-muted-foreground sm:px-6">
        <p>
          {SITE_NAME} shows public filings from the U.S. House Clerk and the SEC. It is for information only and is not investment advice.
          Congressional disclosures can arrive up to 45 days after a trade, and amounts are reported as ranges.
        </p>
        <p className="flex flex-wrap gap-4">
          <Link href="/about/" className="underline-offset-4 hover:underline">About, sources and method</Link>
          <Link href="/about/#terms" className="underline-offset-4 hover:underline">Terms</Link>
          <Link href="/about/#privacy" className="underline-offset-4 hover:underline">Privacy</Link>
        </p>
      </div>
    </footer>
  );
}
