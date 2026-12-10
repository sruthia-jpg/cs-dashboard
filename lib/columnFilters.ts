import { arrForTypes } from "./arr";
import { Account, ArrType } from "./types";
import { SortColumn } from "./sort";
import { criticalityRank, formatCurrency, formatDate } from "./format";

export interface ColumnValue {
  key: string;
  label: string;
  sortKey: number | string;
}

/** column -> set of allowed value keys; an absent/empty set means "no filter, show all" for that column. */
export type ColumnFilterState = Partial<Record<SortColumn, Set<string>>>;

function ownerExtractor(field: "deliveryLead" | "customerSuccess" | "proposedAM") {
  return (a: Account): ColumnValue => {
    const v = a[field] || "—";
    return { key: v, label: v, sortKey: v };
  };
}

function textExtractor(field: "sfUpdates" | "ragComments" | "churnContraction" | "churnContractionReasons" | "opportunity") {
  return (a: Account): ColumnValue => {
    const v = a[field] || "—";
    return { key: v, label: v, sortKey: v };
  };
}

function buildExtractors(arrTypes: ArrType[]): Record<SortColumn, (a: Account) => ColumnValue> {
  return {
    accountName: (a) => ({ key: a.accountName, label: a.accountName, sortKey: a.accountName }),
    tier: (a) => ({ key: a.tier, label: a.tier, sortKey: a.tier }),
    deliveryLead: ownerExtractor("deliveryLead"),
    customerSuccess: ownerExtractor("customerSuccess"),
    proposedAM: ownerExtractor("proposedAM"),
    arr: (a) => {
      const v = arrForTypes(a, arrTypes);
      return { key: String(v), label: formatCurrency(v), sortKey: v };
    },
    health: (a) => ({ key: a.computedHealth, label: a.computedHealth, sortKey: a.computedHealth }),
    containmentPct: (a) => {
      const v = Math.round(a.containmentPct);
      return { key: String(v), label: `${v}%`, sortKey: v };
    },
    consumptionPct: (a) => {
      const v = Math.round(a.consumptionPct);
      return { key: String(v), label: `${v}%`, sortKey: v };
    },
    botCsat: (a) => {
      const v = Math.round(a.botCsat);
      return { key: String(v), label: String(v), sortKey: v };
    },
    renewalDate: (a) => {
      const v = a.renewalDate ?? "—";
      return { key: v, label: formatDate(a.renewalDate), sortKey: v };
    },
    renewalStatus: (a) => ({ key: a.renewalStatus, label: a.renewalStatus, sortKey: a.renewalStatus }),
    renewalCriticality: (a) => {
      const v = a.renewalCriticality || "—";
      return { key: v, label: v, sortKey: criticalityRank(a.renewalCriticality) };
    },
    expansionValue: (a) => {
      if (a.expansionValue <= 0) return { key: "—", label: "—", sortKey: -1 };
      return { key: String(a.expansionValue), label: formatCurrency(a.expansionValue), sortKey: a.expansionValue };
    },
    accountReviewUpdates: (a) => {
      const latest = a.accountReviewUpdates[0];
      if (!latest) return { key: "—", label: "—", sortKey: "" };
      const label = latest.date ? `${formatDate(latest.date)} — ${latest.text}` : latest.text;
      return { key: label, label, sortKey: latest.date ?? "" };
    },
    sfUpdates: textExtractor("sfUpdates"),
    rag: (a) => ({ key: a.rag, label: a.rag, sortKey: a.rag }),
    ragComments: textExtractor("ragComments"),
    churnContraction: textExtractor("churnContraction"),
    churnContractionReasons: textExtractor("churnContractionReasons"),
    opportunity: textExtractor("opportunity"),
    pipelineH2: (a) => {
      if (a.pipelineH2 <= 0) return { key: "—", label: "—", sortKey: -1 };
      return { key: String(a.pipelineH2), label: formatCurrency(a.pipelineH2), sortKey: a.pipelineH2 };
    },
  };
}

export interface ColumnFilterOption {
  key: string;
  label: string;
  count: number;
}

export function getDistinctColumnValues(accounts: Account[], column: SortColumn, arrTypes: ArrType[]): ColumnFilterOption[] {
  const extractor = buildExtractors(arrTypes)[column];
  const map = new Map<string, { label: string; count: number; sortKey: number | string }>();
  for (const a of accounts) {
    const { key, label, sortKey } = extractor(a);
    const existing = map.get(key);
    if (existing) existing.count += 1;
    else map.set(key, { label, count: 1, sortKey });
  }
  return [...map.entries()]
    .sort(([, x], [, y]) => {
      if (typeof x.sortKey === "number" && typeof y.sortKey === "number") return x.sortKey - y.sortKey;
      return String(x.sortKey).localeCompare(String(y.sortKey));
    })
    .map(([key, v]) => ({ key, label: v.label, count: v.count }));
}

export function applyColumnFilters(accounts: Account[], filters: ColumnFilterState, arrTypes: ArrType[]): Account[] {
  const activeCols = (Object.keys(filters) as SortColumn[]).filter((c) => (filters[c]?.size ?? 0) > 0);
  if (activeCols.length === 0) return accounts;
  const extractors = buildExtractors(arrTypes);
  return accounts.filter((a) => activeCols.every((c) => filters[c]!.has(extractors[c](a).key)));
}

export function isColumnFilterActive(filters: ColumnFilterState): boolean {
  return Object.values(filters).some((s) => (s?.size ?? 0) > 0);
}

export function activeColumnFilterCount(filters: ColumnFilterState): number {
  return Object.values(filters).filter((s) => (s?.size ?? 0) > 0).length;
}
