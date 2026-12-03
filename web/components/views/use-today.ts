"use client";
import { useMemo } from "react";

/** Today's date and year in the browser (the pages are built ahead of time, so never at build time). */
export function useToday() {
  return useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return { today, year: Number(today.slice(0, 4)) };
  }, []);
}
