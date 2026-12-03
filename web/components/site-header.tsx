"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LiveStatus } from "@/components/live-status";
import { ThemeToggle } from "@/components/theme";
import { BASE_PATH, SITE_NAME } from "@/lib/paths";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Live" },
  { href: "/leaders/", label: "Leaders" },
  { href: "/congress/", label: "Congress" },
  { href: "/investors/", label: "Investors" },
  { href: "/insiders/", label: "Insiders" },
  { href: "/about/", label: "About" },
];

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7 text-primary" aria-hidden>
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <path d="M7 21l6-6 4 4 8-9" fill="none" stroke="var(--primary-foreground)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SiteHeader() {
  const raw = usePathname() || "/";
  const path = raw.startsWith(BASE_PATH) ? raw.slice(BASE_PATH.length) || "/" : raw;
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")));
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <a href="#main" className="sr-only rounded bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2">Skip to content</a>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 rounded-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring">
          <Logo /> <span>{SITE_NAME}</span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-accent-foreground uppercase">Beta</span>
        </Link>
        <div className="order-3 -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:px-0">
          <nav aria-label="Main">
            <ul className="flex gap-1">
              {NAV.map(n => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={isActive(n.href) ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-9 items-center rounded-full px-3 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                      isActive(n.href) && "bg-foreground text-background hover:bg-foreground hover:text-background",
                    )}
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:block"><LiveStatus /></div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
