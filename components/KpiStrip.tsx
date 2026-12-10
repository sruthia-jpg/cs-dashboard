"use client";

import { arrTypesLabel } from "@/lib/arr";
import { KpiSummary } from "@/lib/kpi";
import { ArrType } from "@/lib/types";
import { formatCurrency, formatCurrencyFull } from "@/lib/format";

function Tile({
  label,
  value,
  sub,
  subClassName,
  hint,
}: {
  label: string;
  value: string;
  sub?: string;
  subClassName?: string;
  /** Tooltip explaining where the number comes from. */
  hint?: string;
}) {
  return (
    <div className="flex-1 min-w-[180px] rounded-lg border border-border bg-panel px-4 py-3 shadow-sm shadow-black/20" title={hint}>
      <div className="text-xs uppercase tracking-wide text-text/60">{label}</div>
      <div className="mt-1 font-display text-2xl font-medium num" title={value}>
        {value}
      </div>
      {sub && <div className={`mt-0.5 text-xs num ${subClassName ?? "text-text/50"}`}>{sub}</div>}
    </div>
  );
}

export default function KpiStrip({ kpi, arrTypes, churnTab }: { kpi: KpiSummary; arrTypes: ArrType[]; churnTab?: string }) {
  const fromChurnTab = kpi.arrAtRiskSource === "churn-tab";
  return (
    <div className="flex flex-wrap gap-3" role="region" aria-label="Portfolio KPIs">
      <Tile label={arrTypesLabel(arrTypes)} value={formatCurrency(kpi.bookArr)} sub={formatCurrencyFull(kpi.bookArr)} />
      <Tile label="Total ARR" value={formatCurrency(kpi.totalArr)} sub={formatCurrencyFull(kpi.totalArr)} />
      <Tile
        label="ARR at risk"
        value={formatCurrency(kpi.arrAtRisk)}
        sub={
          fromChurnTab
            ? `${kpi.arrAtRiskCount} account${kpi.arrAtRiskCount === 1 ? "" : "s"} · ${formatCurrency(kpi.churnedArr)} churned`
            : `${formatCurrency(kpi.arrAtRiskRed)} Red`
        }
        subClassName="text-health-red"
        hint={
          fromChurnTab
            ? `"At Risk" accounts on the ${churnTab} tab, using that tab's ARR. "Churned" is its "Churn" rows.`
            : "Estimated: ARR of accounts whose computed health is not Green."
        }
      />
      <Tile
        label="Renewal exposure (180d)"
        value={formatCurrency(kpi.renewal180Arr)}
        sub={`${kpi.renewal180Count} accounts · ${formatCurrency(kpi.renewal180NotGreenArr)} not green`}
        subClassName="text-health-amber"
      />
      <Tile label="Expansion pipeline" value={formatCurrency(kpi.expansionPipeline)} />
    </div>
  );
}
