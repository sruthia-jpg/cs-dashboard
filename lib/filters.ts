import { Account, ArrType, Health, Tier } from "./types";

export type RenewalWindow = "all" | "90" | "180" | "365";

export interface FilterState {
  tier: Tier[];
  health: Health[];
  region: string[];
  deliveryLead: string[];
  customerSuccess: string[];
  proposedAM: string[];
  renewalWindow: RenewalWindow;
  arrTypes: ArrType[];
  q: string;
}

export const DEFAULT_FILTERS: FilterState = {
  tier: [],
  health: [],
  region: [],
  deliveryLead: [],
  customerSuccess: [],
  proposedAM: [],
  renewalWindow: "all",
  arrTypes: ["Platform", "Voice"],
  q: "",
};

const MULTI_KEYS = [
  "tier",
  "health",
  "region",
  "deliveryLead",
  "customerSuccess",
  "proposedAM",
  "arrTypes",
] as const;
const QUERY_KEY: Record<(typeof MULTI_KEYS)[number], string> = {
  tier: "tier",
  health: "health",
  region: "region",
  deliveryLead: "dl",
  customerSuccess: "cs",
  proposedAM: "pam",
  arrTypes: "arrType",
};

export function filtersFromSearchParams(params: URLSearchParams): FilterState {
  const state: FilterState = { ...DEFAULT_FILTERS };
  for (const key of MULTI_KEYS) {
    const raw = params.get(QUERY_KEY[key]);
    if (raw) {
      (state[key] as string[]) = raw.split(",").filter(Boolean);
    }
  }
  const window = params.get("window");
  if (window === "90" || window === "180" || window === "365") {
    state.renewalWindow = window;
  }
  const q = params.get("q");
  if (q) state.q = q;
  return state;
}

export function filtersToSearchParams(filters: FilterState, extra?: Record<string, string>): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of MULTI_KEYS) {
    const values = filters[key] as string[];
    if (values.length > 0) params.set(QUERY_KEY[key], values.join(","));
  }
  if (filters.renewalWindow !== "all") params.set("window", filters.renewalWindow);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v) params.set(k, v);
    }
  }
  return params;
}

export function isFilterActive(filters: FilterState): boolean {
  return (
    filters.tier.length > 0 ||
    filters.health.length > 0 ||
    filters.region.length > 0 ||
    filters.deliveryLead.length > 0 ||
    filters.customerSuccess.length > 0 ||
    filters.proposedAM.length > 0 ||
    filters.renewalWindow !== "all" ||
    filters.q.trim().length > 0
  );
}

function withinRenewalWindow(account: Account, window: RenewalWindow): boolean {
  if (window === "all") return true;
  const days = account.daysToRenewal;
  if (days == null || days < 0) return false;
  const max = Number(window);
  return days <= max;
}

export function filterAccounts(accounts: Account[], filters: FilterState): Account[] {
  const q = filters.q.trim().toLowerCase();
  return accounts.filter((a) => {
    if (filters.tier.length && !filters.tier.includes(a.tier)) return false;
    if (filters.health.length && !filters.health.includes(a.computedHealth)) return false;
    if (filters.region.length && !filters.region.includes(a.region)) return false;
    if (filters.deliveryLead.length && !filters.deliveryLead.includes(a.deliveryLead)) return false;
    if (filters.customerSuccess.length && !filters.customerSuccess.includes(a.customerSuccess)) return false;
    if (filters.proposedAM.length && !filters.proposedAM.includes(a.proposedAM)) return false;
    if (!withinRenewalWindow(a, filters.renewalWindow)) return false;
    if (q) {
      const haystack = `${a.accountName} ${a.industry} ${a.primaryUseCase}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b));
}
