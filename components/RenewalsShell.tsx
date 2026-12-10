"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AccountsResponse } from "@/lib/types";
import {
  DEFAULT_FILTERS,
  FilterState,
  filterAccounts,
  filtersFromSearchParams,
  filtersToSearchParams,
  uniqueSorted,
} from "@/lib/filters";
import FilterBar from "./FilterBar";
import RenewalRunway from "./RenewalRunway";
import RenewalCriticalitySummary from "./RenewalCriticalitySummary";
import AttentionQueue from "./AttentionQueue";
import DrillDown from "./DrillDown";
import StaleBanner from "./StaleBanner";
import EmptyState from "./EmptyState";

export default function RenewalsShell() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<AccountsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [criticality, setCriticality] = useState<string | null>(null);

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
  const byCriticality = useMemo(
    () => (criticality ? filtered.filter((a) => (a.renewalCriticality || "Not set") === criticality) : filtered),
    [filtered, criticality]
  );

  const deliveryLeadOptions = useMemo(() => uniqueSorted(accounts.map((a) => a.deliveryLead)), [accounts]);
  const customerSuccessOptions = useMemo(() => uniqueSorted(accounts.map((a) => a.customerSuccess)), [accounts]);
  const proposedAMOptions = useMemo(() => uniqueSorted(accounts.map((a) => a.proposedAM)), [accounts]);

  const selectedAccount = accounts.find((a) => a.accountId === selectedId) ?? null;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-2xl font-medium text-text">Renewals</h1>
          <p className="mt-0.5 text-sm text-text/50">Renewal runway and accounts needing attention</p>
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
          <RenewalCriticalitySummary
            accounts={filtered}
            arrTypes={filters.arrTypes}
            selected={criticality}
            onSelect={setCriticality}
          />
          <RenewalRunway accounts={byCriticality} onSelect={setSelectedId} arrTypes={filters.arrTypes} />
          <AttentionQueue accounts={byCriticality} onSelect={setSelectedId} arrTypes={filters.arrTypes} />
        </div>
      )}

      <DrillDown
        account={selectedAccount}
        sheetId={data?.sheetId}
        arrTypes={filters.arrTypes}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
