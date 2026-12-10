"use client";

import { useMemo } from "react";
import { arrForTypes } from "@/lib/arr";
import { Account, ArrType } from "@/lib/types";
import { CRITICALITY_HEX, NO_CRITICALITY_HEX, criticalityBand, criticalityRank, formatCurrency } from "@/lib/format";

interface RenewalCriticalitySummaryProps {
  accounts: Account[];
  arrTypes: ArrType[];
  selected: string | null;
  onSelect: (label: string | null) => void;
}

/** One card per "Renewal Criticality" label from the sheet: account count + ARR. Click to filter, click again to clear. */
export default function RenewalCriticalitySummary({ accounts, arrTypes, selected, onSelect }: RenewalCriticalitySummaryProps) {
  const groups = useMemo(() => {
    const map = new Map<string, { count: number; arr: number }>();
    for (const a of accounts) {
      const label = a.renewalCriticality || "Not set";
      const g = map.get(label) ?? { count: 0, arr: 0 };
      g.count += 1;
      g.arr += arrForTypes(a, arrTypes);
      map.set(label, g);
    }
    return [...map.entries()]
      .map(([label, g]) => ({ label, ...g }))
      .sort((x, y) => criticalityRank(x.label) - criticalityRank(y.label) || x.label.localeCompare(y.label));
  }, [accounts, arrTypes]);

  if (groups.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {groups.map((g) => {
        const band = criticalityBand(g.label);
        const color = band ? CRITICALITY_HEX[band] : NO_CRITICALITY_HEX;
        const active = selected === g.label;
        return (
          <button
            key={g.label}
            onClick={() => onSelect(active ? null : g.label)}
            aria-pressed={active}
            className={`min-w-0 rounded-lg border bg-panel px-3 py-2 text-left shadow-sm shadow-black/20 transition-colors ${
              active ? "border-accent" : "border-border hover:border-accent/60"
            }`}
          >
            <div className="flex items-center gap-1.5 truncate text-xs text-text/60" title={g.label}>
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden />
              {g.label}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="font-display text-xl num" style={{ color }}>
                {g.count}
              </span>
              <span className="truncate text-xs text-text/50 num">{formatCurrency(g.arr)}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
