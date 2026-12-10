import { Account, AccountsResponse, ChurnLoadResult, ParseDiagnostics } from "./types";
import { buildAccounts, loadSampleAccounts } from "./sampleData";
import { fetchSheetRows, fetchSecondarySheetRows } from "./sheets";
import { mergeSheetTables } from "./mergeSheets";
import { churnTabName, loadChurnWatch } from "./churnSheet";

const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry {
  accounts: Account[];
  diagnostics: ParseDiagnostics;
  churn?: ChurnLoadResult;
  fetchedAt: number;
}

// Module-scope cache: lives for the life of the server process (persists across
// requests on a warm Vercel serverless instance, reset on cold start).
let cache: CacheEntry | null = null;

function shouldUseSampleData(): boolean {
  return process.env.USE_SAMPLE_DATA === "true" || !process.env.SHEET_ID;
}

export async function getAccounts(opts: { fresh?: boolean } = {}): Promise<AccountsResponse> {
  const now = Date.now();

  if (shouldUseSampleData()) {
    const { accounts, diagnostics } = loadSampleAccounts();
    return {
      accounts,
      diagnostics,
      source: "sample",
      fetchedAt: new Date(now).toISOString(),
    };
  }

  const sheetId = process.env.SHEET_ID;
  const sheetTab = process.env.SHEET_TAB || "Data";

  if (!opts.fresh && cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    return {
      accounts: cache.accounts,
      diagnostics: cache.diagnostics,
      churn: cache.churn,
      source: "sheet",
      fetchedAt: new Date(cache.fetchedAt).toISOString(),
      sheetId,
      sheetTab,
    };
  }

  try {
    const primaryTable = await fetchSheetRows();
    const secondaryTable = await fetchSecondarySheetRows();
    const table = secondaryTable ? mergeSheetTables(primaryTable, secondaryTable) : primaryTable;
    const built = buildAccounts(table.header, table.rows);
    const { diagnostics } = built;
    let accounts = built.accounts;

    // The churn tab only feeds the ARR at Risk KPI, so a failure here (e.g. the tab was
    // renamed) falls back to the health-based estimate instead of failing the whole load.
    let churn: ChurnLoadResult | undefined;
    try {
      ({ accounts, churn } = await loadChurnWatch(sheetId as string, accounts));
    } catch (err) {
      console.warn(`Couldn't read churn tab "${churnTabName()}":`, err instanceof Error ? err.message : err);
    }

    cache = { accounts, diagnostics, churn, fetchedAt: now };
    return {
      accounts,
      diagnostics,
      churn,
      source: "sheet",
      fetchedAt: new Date(now).toISOString(),
      sheetId,
      sheetTab,
    };
  } catch (err) {
    const staleReason = err instanceof Error ? err.message : "Unknown error fetching sheet";
    if (cache) {
      return {
        accounts: cache.accounts,
        diagnostics: cache.diagnostics,
        churn: cache.churn,
        source: "stale-cache",
        fetchedAt: new Date(cache.fetchedAt).toISOString(),
        stale: true,
        staleReason,
        sheetId,
        sheetTab,
      };
    }
    throw new Error(staleReason);
  }
}
