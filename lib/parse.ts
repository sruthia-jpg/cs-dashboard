/** Parsing helpers for messy sheet cell values: numbers, dates, enums, Y/N. */

import { DatedUpdate } from "./types";

export function parseNumber(value: unknown): number {
  if (value == null) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const raw = String(value).trim();
  if (!raw) return 0;
  const negative = /^\(.*\)$/.test(raw); // accounting-style negatives e.g. "(1,200)"
  const cleaned = raw.replace(/[^0-9.\-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === ".") return 0;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return 0;
  return negative ? -Math.abs(n) : n;
}

export function parseYesNo(value: unknown): boolean {
  const raw = String(value ?? "").trim().toLowerCase();
  return raw === "y" || raw === "yes" || raw === "true" || raw === "1";
}

/**
 * ISO (yyyy-mm-dd), dd/mm/yyyy (also dd-mm-yyyy), "10 Sep 2029" (Google Sheets' d mmm yyyy
 * display format), or "Sep 10, 2029". Returns an ISO date string or null.
 */
export function parseDate(value: unknown): string | null {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return toIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const dmy = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    return toIsoDate(Number(dmy[3]), Number(dmy[2]), Number(dmy[1]));
  }

  const dMonY = raw.match(/^(\d{1,2})[\s\-]+([A-Za-z]{3,})\.?[\s\-,]+(\d{4})$/);
  if (dMonY) {
    const month = monthFromName(dMonY[2] ?? "");
    return month ? toIsoDate(Number(dMonY[3]), month, Number(dMonY[1])) : null;
  }

  const monDY = raw.match(/^([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monDY) {
    const month = monthFromName(monDY[1] ?? "");
    return month ? toIsoDate(Number(monDY[3]), month, Number(monDY[2])) : null;
  }

  return null;
}

const MONTH_NAMES = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/** "Sep", "Sept", "September" → 9. Returns null for anything that isn't a month name. */
function monthFromName(name: string): number | null {
  const lower = name.toLowerCase();
  const idx = MONTH_NAMES.findIndex(
    (full) => lower === full || lower === full.slice(0, 3) || (full === "september" && lower === "sept")
  );
  return idx === -1 ? null : idx + 1;
}

function toIsoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

export function parseEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  const raw = String(value ?? "").trim();
  const match = allowed.find((a) => a.toLowerCase() === raw.toLowerCase());
  return match ?? fallback;
}

/**
 * Splits a multi-line cell of dated entries like "2026-09-01: Did a QBR.\n2026-08-15: Renewal call."
 * into individual entries, sorted most-recent-first. A line without a leading ISO date keeps date: null
 * and sorts after every dated entry.
 */
export function parseUpdateLog(value: unknown): DatedUpdate[] {
  const raw = String(value ?? "");
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const entries: DatedUpdate[] = lines.map((line) => {
    const match = line.match(/^(\d{4}-\d{2}-\d{2})\s*:\s*(.*)$/);
    if (match) return { date: match[1] ?? null, text: match[2] ?? "" };
    return { date: null, text: line };
  });

  return entries.sort((a, b) => {
    if (a.date && b.date) return b.date.localeCompare(a.date);
    if (a.date) return -1;
    if (b.date) return 1;
    return 0;
  });
}

export function parseEnumOrNull<T extends string>(
  value: unknown,
  allowed: readonly T[]
): T | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const match = allowed.find((a) => a.toLowerCase() === raw.toLowerCase());
  return match ?? null;
}
