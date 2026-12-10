import { arrForTypes } from "./arr";
import { criticalityRank } from "./format";
import { Account, ArrType, Health, Tier } from "./types";

export type SortColumn =
  | "accountName"
  | "tier"
  | "deliveryLead"
  | "customerSuccess"
  | "proposedAM"
  | "arr"
  | "health"
  | "containmentPct"
  | "consumptionPct"
  | "botCsat"
  | "renewalDate"
  | "renewalStatus"
  | "renewalCriticality"
  | "expansionValue"
  | "accountReviewUpdates"
  | "sfUpdates"
  | "rag"
  | "ragComments"
  | "churnContraction"
  | "churnContractionReasons"
  | "opportunity"
  | "pipelineH2";

export type SortDirection = "asc" | "desc";

export interface SortState {
  column: SortColumn;
  direction: SortDirection;
}

export const DEFAULT_SORT: SortState = { column: "arr", direction: "desc" };

const HEALTH_ORDER: Record<Health, number> = { Red: 0, Amber: 1, Green: 2 };
const TIER_ORDER: Record<Tier, number> = { Platinum: 0, Gold: 1, Silver: 2, DEAD: 3 };

function compareValues(a: Account, b: Account, column: SortColumn, arrTypes: ArrType[]): number {
  switch (column) {
    case "accountName":
      return a.accountName.localeCompare(b.accountName);
    case "tier":
      return TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
    case "deliveryLead":
      return a.deliveryLead.localeCompare(b.deliveryLead);
    case "customerSuccess":
      return a.customerSuccess.localeCompare(b.customerSuccess);
    case "proposedAM":
      return a.proposedAM.localeCompare(b.proposedAM);
    case "arr":
      return arrForTypes(a, arrTypes) - arrForTypes(b, arrTypes);
    case "health":
      return HEALTH_ORDER[a.computedHealth] - HEALTH_ORDER[b.computedHealth];
    case "containmentPct":
      return a.containmentPct - b.containmentPct;
    case "consumptionPct":
      return a.consumptionPct - b.consumptionPct;
    case "botCsat":
      return a.botCsat - b.botCsat;
    case "renewalDate": {
      const av = a.daysToRenewal ?? Number.POSITIVE_INFINITY;
      const bv = b.daysToRenewal ?? Number.POSITIVE_INFINITY;
      return av - bv;
    }
    case "renewalStatus":
      return a.renewalStatus.localeCompare(b.renewalStatus);
    case "renewalCriticality":
      return criticalityRank(a.renewalCriticality) - criticalityRank(b.renewalCriticality);
    case "expansionValue":
      return a.expansionValue - b.expansionValue;
    case "accountReviewUpdates": {
      const av = a.accountReviewUpdates[0]?.date ?? "";
      const bv = b.accountReviewUpdates[0]?.date ?? "";
      return av.localeCompare(bv);
    }
    case "sfUpdates":
      return a.sfUpdates.localeCompare(b.sfUpdates);
    case "rag":
      return HEALTH_ORDER[a.rag] - HEALTH_ORDER[b.rag];
    case "ragComments":
      return a.ragComments.localeCompare(b.ragComments);
    case "churnContraction":
      return a.churnContraction.localeCompare(b.churnContraction);
    case "churnContractionReasons":
      return a.churnContractionReasons.localeCompare(b.churnContractionReasons);
    case "opportunity":
      return a.opportunity.localeCompare(b.opportunity);
    case "pipelineH2":
      return a.pipelineH2 - b.pipelineH2;
    default:
      return 0;
  }
}

export function sortAccounts(accounts: Account[], sort: SortState, arrTypes: ArrType[]): Account[] {
  const sorted = [...accounts].sort((a, b) => compareValues(a, b, sort.column, arrTypes));
  return sort.direction === "asc" ? sorted : sorted.reverse();
}

export function sortStateFromParam(raw: string | null): SortState {
  if (!raw) return DEFAULT_SORT;
  const [column, direction] = raw.split(":");
  const validColumns: SortColumn[] = [
    "accountName",
    "tier",
    "deliveryLead",
    "customerSuccess",
    "proposedAM",
    "arr",
    "health",
    "containmentPct",
    "consumptionPct",
    "botCsat",
    "renewalDate",
    "renewalStatus",
    "renewalCriticality",
    "expansionValue",
    "accountReviewUpdates",
    "sfUpdates",
    "rag",
    "ragComments",
    "churnContraction",
    "churnContractionReasons",
    "opportunity",
    "pipelineH2",
  ];
  if (!validColumns.includes(column as SortColumn)) return DEFAULT_SORT;
  return {
    column: column as SortColumn,
    direction: direction === "asc" ? "asc" : "desc",
  };
}

export function sortStateToParam(sort: SortState): string {
  return `${sort.column}:${sort.direction}`;
}
