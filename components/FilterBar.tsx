"use client";

import { ArrType, Health, Tier } from "@/lib/types";
import { ARR_TYPES } from "@/lib/arr";
import { FilterState, RenewalWindow, isFilterActive } from "@/lib/filters";
import MultiSelectFilter from "./MultiSelectFilter";

const TIERS: Tier[] = ["Platinum", "Gold", "Silver", "DEAD"];
const HEALTHS: Health[] = ["Green", "Amber", "Red"];
const REGIONS = ["West", "North", "South", "East"];

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  deliveryLeadOptions: string[];
  customerSuccessOptions: string[];
  proposedAMOptions: string[];
}

export default function FilterBar({
  filters,
  onChange,
  onReset,
  deliveryLeadOptions,
  customerSuccessOptions,
  proposedAMOptions,
}: FilterBarProps) {
  const set = <K extends keyof FilterState>(key: K, value: FilterState[K]) =>
    onChange({ ...filters, [key]: value });

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-panel/60 p-3">
      <MultiSelectFilter label="Tier" options={TIERS} selected={filters.tier} onChange={(v) => set("tier", v as Tier[])} />
      <MultiSelectFilter label="Health" options={HEALTHS} selected={filters.health} onChange={(v) => set("health", v as Health[])} />
      <MultiSelectFilter label="Region" options={REGIONS} selected={filters.region} onChange={(v) => set("region", v)} />
      <MultiSelectFilter
        label="Delivery Lead"
        options={deliveryLeadOptions}
        selected={filters.deliveryLead}
        onChange={(v) => set("deliveryLead", v)}
      />
      <MultiSelectFilter
        label="Customer Success Manager"
        options={customerSuccessOptions}
        selected={filters.customerSuccess}
        onChange={(v) => set("customerSuccess", v)}
      />
      <MultiSelectFilter
        label="Account Manager"
        options={proposedAMOptions}
        selected={filters.proposedAM}
        onChange={(v) => set("proposedAM", v)}
      />
      <MultiSelectFilter
        label="ARR Type"
        options={ARR_TYPES}
        selected={filters.arrTypes}
        onChange={(v) => set("arrTypes", v as ArrType[])}
      />

      <select
        value={filters.renewalWindow}
        onChange={(e) => set("renewalWindow", e.target.value as RenewalWindow)}
        className="rounded-md border border-border bg-panel px-3 py-1.5 text-sm text-text transition-colors hover:border-accent/60"
        aria-label="Renewal window"
      >
        <option value="all">All renewals</option>
        <option value="90">Next 90 days</option>
        <option value="180">Next 180 days</option>
        <option value="365">Next 365 days</option>
      </select>

      <input
        type="search"
        value={filters.q}
        onChange={(e) => set("q", e.target.value)}
        placeholder="Search name, industry, use case…"
        className="min-w-[220px] flex-1 rounded-md border border-border bg-panel px-3 py-1.5 text-sm text-text placeholder:text-text/40"
        aria-label="Search accounts"
      />

      {isFilterActive(filters) && (
        <button
          onClick={onReset}
          className="rounded-md border border-border px-3 py-1.5 text-sm text-text/70 transition-colors hover:border-accent/60 hover:text-text"
        >
          Reset
        </button>
      )}
    </div>
  );
}
