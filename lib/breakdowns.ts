import { arrForTypes } from "./arr";
import { Account, ArrType, Health, Tier } from "./types";
import { HEALTH_HEX } from "./format";

export interface BreakdownRow {
  label: string;
  value: number;
  color?: string;
}

function sumBy(accounts: Account[], amount: (a: Account) => number, key: (a: Account) => string): Map<string, number> {
  const map = new Map<string, number>();
  for (const a of accounts) {
    const k = key(a) || "Unknown";
    map.set(k, (map.get(k) ?? 0) + amount(a));
  }
  return map;
}

function sortedRows(map: Map<string, number>): BreakdownRow[] {
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function arrByRegion(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  return sortedRows(sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.region));
}

export function arrByDeliveryLead(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  return sortedRows(sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.deliveryLead));
}

export function arrByCustomerSuccess(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  return sortedRows(sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.customerSuccess));
}

export function arrByProposedAM(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  return sortedRows(sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.proposedAM));
}

const HEALTH_ORDER: readonly Health[] = ["Green", "Amber", "Red"];

export function arrByHealth(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  const map = sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.computedHealth);
  return HEALTH_ORDER.map((h) => ({ label: h, value: map.get(h) ?? 0, color: HEALTH_HEX[h] }));
}

const TIER_ORDER: readonly Tier[] = ["Platinum", "Gold", "Silver", "DEAD"];

export function arrByTier(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  const map = sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.tier);
  return TIER_ORDER.map((t) => ({ label: t, value: map.get(t) ?? 0 }));
}

const RAG_ORDER: readonly Health[] = ["Green", "Amber", "Red"];

export function arrByRag(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  const map = sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.rag);
  return RAG_ORDER.map((r) => ({ label: r, value: map.get(r) ?? 0, color: HEALTH_HEX[r] }));
}

export function arrByChurnContraction(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  return sortedRows(sumBy(accounts, (a) => arrForTypes(a, arrTypes), (a) => a.churnContraction.trim() || "None"));
}

export function arrByChurn(accounts: Account[], arrTypes: ArrType[]): BreakdownRow[] {
  let churned = 0;
  let active = 0;
  for (const a of accounts) {
    const v = arrForTypes(a, arrTypes);
    if (a.churned) churned += v;
    else active += v;
  }
  return [
    { label: "Active", value: active, color: HEALTH_HEX.Green },
    { label: "Churned", value: churned, color: HEALTH_HEX.Red },
  ];
}
