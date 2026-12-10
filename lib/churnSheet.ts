import { normalizeHeader } from "./headerMap";
import { parseNumber } from "./parse";
import { SheetTable, fetchTable } from "./sheets";
import { Account, ChurnLoadResult, ChurnWatch, ChurnWatchStatus } from "./types";

export const DEFAULT_CHURN_TAB = "Churn/Potential Churn";

export function churnTabName(): string {
  return process.env.CHURN_TAB || DEFAULT_CHURN_TAB;
}

interface ChurnEntry extends ChurnWatch {
  accountId: string;
  accountName: string;
}

const COLUMNS = {
  accountName: ["accountname"],
  accountId: ["customerid", "accountid"],
  status: ["status"],
  platformArr: ["platform"],
  voiceArr: ["voice"],
  cpaasArr: ["cpaas"],
  totalArr: ["totalarr"],
} as const;

function parseStatus(raw: string): ChurnWatchStatus | null {
  if (/churn/i.test(raw)) return "Churn";
  if (/risk/i.test(raw)) return "At Risk";
  return null;
}

/** Rows without an account name/ID (e.g. the tab's totals row) or a recognised status are skipped. */
export function parseChurnTable(table: SheetTable): ChurnEntry[] {
  const normalized = table.header.map(normalizeHeader);
  const idx = Object.fromEntries(
    Object.entries(COLUMNS).map(([field, aliases]) => [
      field,
      normalized.findIndex((h) => (aliases as readonly string[]).includes(h)),
    ])
  ) as Record<keyof typeof COLUMNS, number>;
  const get = (row: string[], i: number) => (i >= 0 ? (row[i] ?? "").toString().trim() : "");

  const entries: ChurnEntry[] = [];
  for (const row of table.rows) {
    const accountName = get(row, idx.accountName);
    const accountId = get(row, idx.accountId);
    const status = parseStatus(get(row, idx.status));
    if ((!accountName && !accountId) || !status) continue;
    entries.push({
      accountId,
      accountName,
      status,
      platformArr: parseNumber(get(row, idx.platformArr)),
      voiceArr: parseNumber(get(row, idx.voiceArr)),
      cpaasArr: parseNumber(get(row, idx.cpaasArr)),
      totalArr: parseNumber(get(row, idx.totalArr)),
    });
  }
  return entries;
}

/** Matches churn-tab rows to accounts by Customer ID, falling back to Account Name. */
export function attachChurnWatch(accounts: Account[], entries: ChurnEntry[]): { accounts: Account[]; unmatched: string[] } {
  const byId = new Map<string, ChurnEntry>();
  const byName = new Map<string, ChurnEntry>();
  for (const e of entries) {
    if (e.accountId) byId.set(normalizeHeader(e.accountId), e);
    if (e.accountName) byName.set(normalizeHeader(e.accountName), e);
  }

  const matched = new Set<ChurnEntry>();
  const result = accounts.map((a) => {
    const entry = byId.get(normalizeHeader(a.accountId)) ?? byName.get(normalizeHeader(a.accountName));
    if (!entry) return a;
    matched.add(entry);
    const { status, platformArr, voiceArr, cpaasArr, totalArr } = entry;
    return { ...a, churnWatch: { status, platformArr, voiceArr, cpaasArr, totalArr } };
  });

  const unmatched = entries.filter((e) => !matched.has(e)).map((e) => e.accountName || e.accountId);
  return { accounts: result, unmatched };
}

/** Reads the churn tab from the primary spreadsheet and attaches it to `accounts`. */
export async function loadChurnWatch(sheetId: string, accounts: Account[]): Promise<{ accounts: Account[]; churn: ChurnLoadResult }> {
  const tab = churnTabName();
  const table = await fetchTable({ sheetId, tab });
  const { accounts: withChurn, unmatched } = attachChurnWatch(accounts, parseChurnTable(table));
  return { accounts: withChurn, churn: { tab, unmatched } };
}
