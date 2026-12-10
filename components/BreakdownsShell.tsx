"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AccountsResponse } from "@/lib/types";
import { arrTypesLabel } from "@/lib/arr";
import {
  arrByChurn,
  arrByCustomerSuccess,
  arrByDeliveryLead,
  arrByHealth,
  arrByProposedAM,
  arrByRegion,
  arrByTier,
} from "@/lib/breakdowns";
import { DEFAULT_FILTERS, FilterState, filterAccounts, filtersFromSearchParams, filtersToSearchParams, uniqueSorted } from "@/lib/filters";
import ArrBreakdownChart from "./ArrBreakdownChart";
import ArrBreakdownPieChart from "./ArrBreakdownPieChart";
import FilterBar from "./FilterBar";
import StaleBanner from "./StaleBanner";
import EmptyState from "./EmptyState";

export default function BreakdownsShell() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<AccountsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filters = useMemo(() => filtersFromSearchParams(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: FilterState) => {
      const params = filtersToSearchParams(next);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router]
  );
  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const load = useCallback(async (fresh: boolean) => {
    if (fresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/accounts${fresh ? "?fresh=1" : ""}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
      setData(json as AccountsResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load accounts");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const accounts = useMemo(() => data?.accounts ?? [], [data]);
  const filtered = useMemo(() => filterAccounts(accounts, filters), [accounts, filters]);

  const deliveryLeadOptions = useMemo(() => uniqueSorted(accounts.map((a) => a.deliveryLead)), [accounts]);
  const customerSuccessOptions = useMemo(() => uniqueSorted(accounts.map((a) => a.customerSuccess)), [accounts]);
  const proposedAMOptions = useMemo(() => uniqueSorted(accounts.map((a) => a.proposedAM)), [accounts]);

  const arrLabel = arrTypesLabel(filters.arrTypes);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-2xl font-medium text-text">ARR Breakdowns</h1>
          <p className="mt-0.5 text-sm text-text/50">{arrLabel} sliced by region, health, owner, tier, and churn</p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="rounded-md border border-border bg-panel px-3 py-1.5 text-sm text-text transition-colors hover:border-accent/60 disabled:opacity-50"
        >
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {data?.stale && (
        <div className="mb-4">
          <StaleBanner reason={data.staleReason} fetchedAt={data.fetchedAt} />
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-md border border-health-red/40 bg-health-red/10 px-3 py-2 text-sm text-health-red">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center gap-3 py-24 text-text/50">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent" />
          <span className="text-sm">Loading accounts…</span>
        </div>
      ) : accounts.length === 0 ? (
        <EmptyState sheetTab={data?.sheetTab} />
      ) : (
        <div className="space-y-5">
          <FilterBar
            filters={filters}
            onChange={setFilters}
            onReset={resetFilters}
            deliveryLeadOptions={deliveryLeadOptions}
            customerSuccessOptions={customerSuccessOptions}
            proposedAMOptions={proposedAMOptions}
          />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ArrBreakdownPieChart title={`${arrLabel} by region`} data={arrByRegion(filtered, filters.arrTypes)} />
            <ArrBreakdownPieChart title={`${arrLabel} by health`} data={arrByHealth(filtered, filters.arrTypes)} />
            <ArrBreakdownChart title={`${arrLabel} by Delivery Lead`} data={arrByDeliveryLead(filtered, filters.arrTypes)} />
            <ArrBreakdownChart title={`${arrLabel} by Customer Success Manager`} data={arrByCustomerSuccess(filtered, filters.arrTypes)} />
            <ArrBreakdownChart title={`${arrLabel} by Account Manager`} data={arrByProposedAM(filtered, filters.arrTypes)} />
            <ArrBreakdownPieChart title={`${arrLabel} by tier`} data={arrByTier(filtered, filters.arrTypes)} />
            <ArrBreakdownPieChart title={`Active vs. churned ${arrLabel}`} data={arrByChurn(filtered, filters.arrTypes)} />
          </div>
        </div>
      )}
    </div>
  );
}
