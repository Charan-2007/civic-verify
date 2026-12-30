import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/**
 * Formats an ISO date string (e.g. "2026-04-02") into human-readable "2 Apr 2026"
 * without timezone drift. Falls back gracefully if already formatted or unparseable.
 */
export function formatDisplayDate(input: string | null | undefined): string {
  const raw = (input ?? "").trim();
  if (!raw) return "—";
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const monthIdx = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    if (monthIdx >= 0 && monthIdx < 12 && day >= 1 && day <= 31) {
      return `${day} ${SHORT_MONTHS[monthIdx]} ${year}`;
    }
  }
  const dmyMatch = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const monthIdx = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    if (monthIdx >= 0 && monthIdx < 12 && day >= 1 && day <= 31) {
      return `${day} ${SHORT_MONTHS[monthIdx]} ${year}`;
    }
  }
  return raw;
}
