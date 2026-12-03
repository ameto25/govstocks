import { describe, expect, it } from "vitest";
import { cleanAsset, money, ownerLabel, pct, relativeTime, reportLabel, safeUrl, slugify } from "./format";

describe("format", () => {
  it("money abbreviates", () => {
    expect(money(950)).toBe("$950");
    expect(money(15_001)).toBe("$15K");
    expect(money(2_500_000)).toBe("$2.5M");
    expect(money(304_196_581_325)).toBe("$304B");
    expect(money(-8_000)).toBe("-$8K");
    expect(money(null)).toBe("–");
  });
  it("pct signs", () => {
    expect(pct(0.123)).toBe("+12.3%");
    expect(pct(-0.05)).toBe("-5.0%");
    expect(pct(undefined)).toBe("–");
  });
  it("cleanAsset removes ticker and type", () => {
    expect(cleanAsset("Accenture plc Class A Ordinary Shares (ACN) [ST]")).toBe("Accenture plc Class A Ordinary Shares");
  });
  it("slugify is url-safe", () => {
    expect(slugify('Garland "Andy" Barr')).toBe("garland-andy-barr");
    expect(slugify("Rebecca 'Becca' Balint")).toBe("rebecca-becca-balint");
    expect(slugify("Nydia M. Velázquez")).toBe("nydia-m-velazquez");
  });
  it("safeUrl only allows https", () => {
    expect(safeUrl("https://www.sec.gov/x")).toBe("https://www.sec.gov/x");
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("http://example.com")).toBeNull();
    expect(safeUrl("not a url")).toBeNull();
  });
  it("labels", () => {
    expect(ownerLabel("SP")).toBe("Spouse");
    expect(ownerLabel("")).toBe("Self");
    expect(reportLabel("https://x/1.pdf")).toBe("PDF");
    expect(reportLabel("https://efdsearch.senate.gov/search/view/ptr/abc/")).toBe("Report");
  });
  it("relativeTime", () => {
    const now = Date.parse("2026-12-03T12:00:00Z");
    expect(relativeTime("2026-12-03T11:59:30Z", now)).toBe("just now");
    expect(relativeTime("2026-12-03T11:30:00Z", now)).toBe("30 min ago");
    expect(relativeTime("2026-12-03T09:00:00Z", now)).toBe("3 h ago");
  });
});
