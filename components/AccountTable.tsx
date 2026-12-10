"use client";

import { useMemo, useState } from "react";
import { arrForTypes, arrTypesLabel } from "@/lib/arr";
import { Account, ArrType } from "@/lib/types";
import { SortColumn, SortState } from "@/lib/sort";
import { formatCurrency, formatDate, formatDaysToRenewal, renewalUrgencyColor, thresholdColor } from "@/lib/format";
import {
  ColumnFilterState,
  activeColumnFilterCount,
  applyColumnFilters,
  getDistinctColumnValues,
  isColumnFilterActive,
} from "@/lib/columnFilters";
import HealthBadge from "./HealthBadge";
import CriticalityBadge from "./CriticalityBadge";
import ProgressBar from "./ProgressBar";
import ColumnFilterMenu from "./ColumnFilterMenu";
import AccountReviewUpdatesCell from "./AccountReviewUpdatesCell";

interface Column {
  key: SortColumn;
  label: string;
  align?: "left" | "right";
}

const BASE_COLUMNS: Column[] = [
  { key: "accountName", label: "Account" },
  { key: "tier", label: "Tier" },
  { key: "deliveryLead", label: "Delivery Lead" },
  { key: "customerSuccess", label: "Customer Success Manager" },
  { key: "proposedAM", label: "Account Manager" },
];

const REST_COLUMNS: Column[] = [
  { key: "health", label: "Health" },
  { key: "containmentPct", label: "Containment", align: "right" },
  { key: "consumptionPct", label: "Consumption", align: "right" },
  { key: "botCsat", label: "CSAT", align: "right" },
  { key: "renewalDate", label: "Renewal", align: "right" },
  { key: "renewalCriticality", label: "Criticality" },
  { key: "renewalStatus", label: "Status" },
  { key: "expansionValue", label: "Expansion", align: "right" },
  { key: "accountReviewUpdates", label: "Account Review Updates" },
  { key: "sfUpdates", label: "SF Updates" },
  { key: "rag", label: "RAG" },
  { key: "ragComments", label: "RAG Comments" },
  { key: "churnContraction", label: "Churn / Contraction" },
  { key: "churnContractionReasons", label: "Churn / Contraction Reasons" },
  { key: "opportunity", label: "Opportunity" },
  { key: "pipelineH2", label: "Pipeline H2 ($)", align: "right" },
];

interface AccountTableProps {
  accounts: Account[];
  sort: SortState;
  onSortChange: (next: SortState) => void;
  onSelect: (accountId: string) => void;
  arrTypes: ArrType[];
}

export default function AccountTable({ accounts, sort, onSortChange, onSelect, arrTypes }: AccountTableProps) {
  const [columnFilters, setColumnFilters] = useState<ColumnFilterState>({});

  const columns: Column[] = [
    ...BASE_COLUMNS,
    { key: "arr", label: arrTypesLabel(arrTypes), align: "right" },
    ...REST_COLUMNS,
  ];

  const toggleSort = (column: SortColumn) => {
    if (sort.column === column) {
      onSortChange({ column, direction: sort.direction === "asc" ? "desc" : "asc" });
    } else {
      onSortChange({ column, direction: "desc" });
    }
  };

  const filtered = useMemo(
    () => applyColumnFilters(accounts, columnFilters, arrTypes),
    [accounts, columnFilters, arrTypes]
  );
  const filterActive = isColumnFilterActive(columnFilters);

  return (
    <div>
      {filterActive && (
        <div className="mb-2 flex items-center justify-between px-1 text-xs text-text/60">
          <span>
            {activeColumnFilterCount(columnFilters)} column filter{activeColumnFilterCount(columnFilters) === 1 ? "" : "s"}{" "}
            active · showing {filtered.length} of {accounts.length}
          </span>
          <button onClick={() => setColumnFilters({})} className="text-accent hover:underline">
            Clear all filters
          </button>
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-border shadow-sm shadow-black/20">
        <table className="w-full min-w-[960px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-panel/80 text-left text-xs uppercase tracking-wide text-text/60">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3 py-2 font-medium ${col.align === "right" ? "text-right" : ""}`}
                  aria-sort={sort.column === col.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                >
                  <div className={`inline-flex items-center gap-1 ${col.align === "right" ? "flex-row-reverse" : ""}`}>
                    <button onClick={() => toggleSort(col.key)} className="inline-flex items-center gap-1 hover:text-text">
                      {col.label}
                      {sort.column === col.key && <span aria-hidden>{sort.direction === "asc" ? "▲" : "▼"}</span>}
                    </button>
                    <ColumnFilterMenu
                      options={getDistinctColumnValues(accounts, col.key, arrTypes)}
                      selected={columnFilters[col.key] ?? new Set()}
                      onChange={(next) => setColumnFilters((prev) => ({ ...prev, [col.key]: next }))}
                    />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr
                key={a.accountId}
                onClick={() => onSelect(a.accountId)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSelect(a.accountId);
                }}
                className="cursor-pointer border-b border-border/60 hover:bg-white/5 focus:bg-white/5"
              >
                <td className="px-3 py-2">
                  <div className="font-medium text-text">{a.accountName}</div>
                  <div className="text-xs text-text/50">{a.industry || "—"}</div>
                </td>
                <td className="px-3 py-2 text-text/80">{a.tier}</td>
                <td className="px-3 py-2 text-text/80">{a.deliveryLead || "—"}</td>
                <td className="px-3 py-2 text-text/80">{a.customerSuccess || "—"}</td>
                <td className="px-3 py-2 text-text/80">{a.proposedAM || "—"}</td>
                <td className="px-3 py-2 text-right num">{formatCurrency(arrForTypes(a, arrTypes))}</td>
                <td className="px-3 py-2">
                  <HealthBadge health={a.computedHealth} overridden={a.healthOverridden} />
                </td>
                <td className="px-3 py-2 text-right num" style={{ color: thresholdColor(a.containmentPct, 80, 50) }}>
                  {Math.round(a.containmentPct)}%
                </td>
                <td className="px-3 py-2">
                  <ProgressBar pct={a.consumptionPct} color={thresholdColor(a.consumptionPct, 80, 50)} />
                </td>
                <td className="px-3 py-2 text-right num">{Math.round(a.botCsat)}</td>
                <td className="px-3 py-2 text-right">
                  <div className="num">{formatDate(a.renewalDate)}</div>
                  <div className="num text-xs" style={{ color: renewalUrgencyColor(a.daysToRenewal) }}>
                    {formatDaysToRenewal(a.daysToRenewal)}
                  </div>
                </td>
                <td className="px-3 py-2">
                  <CriticalityBadge label={a.renewalCriticality} />
                </td>
                <td className="px-3 py-2 text-text/80">{a.renewalStatus}</td>
                <td className="px-3 py-2 text-right num">{a.expansionValue > 0 ? formatCurrency(a.expansionValue) : "—"}</td>
                <td className="px-3 py-2 text-text/80">
                  <AccountReviewUpdatesCell updates={a.accountReviewUpdates} />
                </td>
                <td className="max-w-[220px] truncate px-3 py-2 text-text/80" title={a.sfUpdates}>
                  {a.sfUpdates || "—"}
                </td>
                <td className="px-3 py-2">
                  <HealthBadge health={a.rag} />
                </td>
                <td className="max-w-[220px] truncate px-3 py-2 text-text/80" title={a.ragComments}>
                  {a.ragComments || "—"}
                </td>
                <td className="px-3 py-2 text-text/80">{a.churnContraction || "—"}</td>
                <td className="max-w-[220px] truncate px-3 py-2 text-text/80" title={a.churnContractionReasons}>
                  {a.churnContractionReasons || "—"}
                </td>
                <td className="max-w-[220px] truncate px-3 py-2 text-text/80" title={a.opportunity}>
                  {a.opportunity || "—"}
                </td>
                <td className="px-3 py-2 text-right num">{a.pipelineH2 > 0 ? formatCurrency(a.pipelineH2) : "—"}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-text/50">
                  No accounts match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
