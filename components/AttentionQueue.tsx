"use client";

import { useMemo, useState } from "react";
import { arrForTypes } from "@/lib/arr";
import { Account, ArrType } from "@/lib/types";
import { formatCurrency, formatDaysToRenewal, renewalUrgencyColor } from "@/lib/format";
import HealthBadge from "./HealthBadge";
import CriticalityBadge from "./CriticalityBadge";

interface AttentionQueueProps {
  accounts: Account[];
  onSelect: (accountId: string) => void;
  arrTypes: ArrType[];
}

type RenewalWindow = "90" | "180" | "365";

export default function AttentionQueue({ accounts, onSelect, arrTypes }: AttentionQueueProps) {
  const [renewalWindow, setRenewalWindow] = useState<RenewalWindow>("90");

  const queue = useMemo(() => {
    const max = Number(renewalWindow);
    return accounts
      .filter((a) => a.daysToRenewal != null && a.daysToRenewal >= 0 && a.daysToRenewal <= max)
      .sort((a, b) => (a.daysToRenewal ?? Infinity) - (b.daysToRenewal ?? Infinity));
  }, [accounts, renewalWindow]);

  return (
    <div className="rounded-lg border border-border bg-panel p-3 shadow-sm shadow-black/20">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium text-text/80">Next {renewalWindow} days</h2>
          <select
            value={renewalWindow}
            onChange={(e) => setRenewalWindow(e.target.value as RenewalWindow)}
            className="rounded-md border border-border bg-panel px-2 py-1 text-xs text-text transition-colors hover:border-accent/60"
            aria-label="Attention queue renewal window"
          >
            <option value="90">Next 90 days</option>
            <option value="180">180 days</option>
            <option value="365">365 days</option>
          </select>
        </div>
        <span className="text-xs text-text/50 num">{queue.length} accounts</span>
      </div>
      {queue.length === 0 ? (
        <div className="p-6 text-center text-sm text-text/50">Nothing needs attention right now.</div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {queue.map((a) => (
            <button
              key={a.accountId}
              onClick={() => onSelect(a.accountId)}
              className="flex flex-col gap-2 rounded-lg border border-border bg-bg/60 p-3 text-left transition-colors hover:border-accent/60"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium text-text">{a.accountName}</div>
                  <div className="text-xs text-text/50">
                    {a.tier} · {formatCurrency(arrForTypes(a, arrTypes))}
                  </div>
                </div>
                <HealthBadge health={a.computedHealth} overridden={a.healthOverridden} />
              </div>
              <div className="text-xs text-text/70 line-clamp-2">{a.nextAction || "No next action logged."}</div>
              {a.renewalCriticality && <CriticalityBadge label={a.renewalCriticality} />}
              <div className="flex items-center justify-between text-xs">
                <span className="text-text/50">{a.actionOwner || "Unassigned"}</span>
                <span className="num" style={{ color: renewalUrgencyColor(a.daysToRenewal) }}>
                  Renews {formatDaysToRenewal(a.daysToRenewal)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
