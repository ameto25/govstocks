import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme";
import { TickerIndexProvider } from "@/components/ticker-index";
import { DataProvider } from "@/lib/data";
import { SITE_NAME, SITE_URL } from "@/lib/paths";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Beta: search engines stay out until launch. Build with SITE_INDEX=1 to allow indexing.
const index = process.env.SITE_INDEX === "1";
const description = "Track stock trades disclosed by members of Congress, famous investors (13F) and company insiders (Form 4), from public filings.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: Congress, investor and insider trades`, template: `%s · ${SITE_NAME}` },
  description,
  applicationName: SITE_NAME,
  robots: index ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description },
  twitter: { card: "summary", title: SITE_NAME, description },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0c0f" },
  ],
};

// Static hosting can't send security headers, so the policy goes in a meta tag. Inline scripts are
// needed by Next's static export and next-themes; nothing is loaded from other origins.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable} antialiased`}>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider>
          <DataProvider>
          <TickerIndexProvider>
            <SiteHeader />
            <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8">
              {children}
            </main>
            <SiteFooter />
          </TickerIndexProvider>
          </DataProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
