import type { Metadata } from "next";
import { ExternalLink } from "@/components/links";
import { PageHeader } from "@/components/widgets";
import { SITE_NAME } from "@/lib/paths";

export const metadata: Metadata = { title: "About, sources and method", description: `Where ${SITE_NAME} data comes from, how it is calculated, and the terms of use.` };

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 rounded-2xl border bg-card p-5 shadow-sm">
      <h2 id={`${id}-h`} className="mb-3 text-lg font-semibold tracking-tight">{title}</h2>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

// [REVISIÓN LEGAL] The texts in "Not investment advice", "Terms" and "Privacy" are drafts: a lawyer must review them before any commercial launch.
export default function Page() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="About" description={`${SITE_NAME} brings together trades disclosed in public U.S. government filings.`} />
      <Section id="sources" title="Sources">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Congress:</strong> Periodic Transaction Reports filed with the <ExternalLink href="https://disclosures-clerk.house.gov/">Clerk of the U.S. House</ExternalLink> under the STOCK Act. Senate reports are not included yet.</li>
          <li><strong>Famous investors:</strong> quarterly Form 13F filings on <ExternalLink href="https://www.sec.gov/edgar/search/">SEC EDGAR</ExternalLink>.</li>
          <li><strong>Company insiders:</strong> Form 4 filings on SEC EDGAR, from the latest feed (about 30 days).</li>
        </ul>
        <p>The data is refreshed about every 15 minutes. Each row links to the original filing.</p>
      </Section>
      <Section id="method" title="Method and limits">
        <ul className="list-disc space-y-2 pl-5">
          <li>Members of Congress report amounts as ranges (for example $1,001–$15,000). Volumes and positions use the midpoint of each range and are estimates.</li>
          <li>Disclosures can arrive up to 45 days after a trade, and 13F filings up to 45 days after the quarter ends.</li>
          <li>Scanned paper filings can&apos;t be read automatically and are counted but not shown.</li>
          <li>Returns and comparisons with the S&amp;P 500 will appear once a licensed price feed is connected.</li>
        </ul>
      </Section>
      <Section id="advice" title="Not investment advice">
        <p>{SITE_NAME} publishes public information for general, educational purposes. Nothing here is a recommendation to buy or sell any security, and it is not personalized to anyone&apos;s situation. Do your own research or talk to a licensed professional.</p>
      </Section>
      <Section id="terms" title="Terms">
        <p>The information is provided &ldquo;as is&rdquo;, without warranties of accuracy or completeness. Filings may contain errors from the filer or from automatic reading. Always check the original filing.</p>
        <p>Federal law (5 U.S.C. § 13107(c)) restricts the use of congressional financial disclosure reports: they may not be used for any unlawful or commercial purpose (other than by news and communications media for dissemination to the general public), to determine anyone&apos;s credit rating, or to solicit money.</p>
      </Section>
      <Section id="privacy" title="Privacy">
        <p>This site does not use cookies, analytics or trackers, and it does not collect personal data. Your theme choice is saved in your browser only.</p>
      </Section>
    </div>
  );
}
