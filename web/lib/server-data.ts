// Build-time access to the data files (copied into public/data by scripts/copy-data.mjs).
// Used by generateStaticParams and page metadata only; the browser always loads fresh copies (lib/data.tsx).
import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { CongressFile, Dataset, InsidersFile, InvestorsFile, Meta } from "./types";

const DIR = path.join(process.cwd(), "public", "data");

function read<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8")) as T;
  } catch {
    return null;
  }
}

let cache: Dataset | null = null;
export function buildDataset(): Dataset {
  cache ??= {
    meta: read<Meta>("meta.json"),
    congress: read<CongressFile>("congress.json"),
    insiders: read<InsidersFile>("insiders.json"),
    investors: read<InvestorsFile>("investors.json"),
  };
  return cache;
}
