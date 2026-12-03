// Formatting helpers shared by every view. Pure functions: tested in lib/format.test.ts.

export function money(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "–";
  const a = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(a >= 1e10 ? 0 : 1)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(0)}K`;
  return `${sign}$${a.toFixed(0)}`;
}

export function num(v: number | null | undefined): string {
  return v == null || Number.isNaN(v) ? "–" : Math.round(v).toLocaleString("en-US");
}

export function pct(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "–";
  return `${v > 0 ? "+" : ""}${(v * 100).toFixed(1)}%`;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "–";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** "just now", "5 min ago", "3 h ago", or a date for anything older than a day. */
export function relativeTime(ts: string, now = Date.now()): string {
  if (!ts.includes("T")) return fmtDate(ts);
  const s = (now - new Date(ts).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtDate(ts.slice(0, 10));
}

export function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b([a-z])/g, c => c.toUpperCase());
}

/** "Accenture plc Class A (ACN) [ST]" -> "Accenture plc Class A" */
export function cleanAsset(asset: string): string {
  return asset.replace(/\s*\([A-Z0-9.\-]+\)\s*/, " ").replace(/\s*\[[A-Z]{2}\]\s*/, "").replace(/\s+/g, " ").trim();
}

export const OWNER_LABEL: Record<string, string> = { SP: "Spouse", JT: "Joint", DC: "Child" };

export function ownerLabel(owner: string): string {
  return owner ? OWNER_LABEL[owner] ?? owner : "Self";
}

/** URL-safe slug for a person's name: "Garland \"Andy\" Barr" -> "garland-andy-barr" */
export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Only https links from the data files are rendered as links. */
export function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Report label by source document: House PTRs are PDFs, Senate reports are web pages. */
export function reportLabel(url: string): string {
  return /\.pdf($|\?)/i.test(url) ? "PDF" : "Report";
}

export const initials = (n: string) =>
  n.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join("");
