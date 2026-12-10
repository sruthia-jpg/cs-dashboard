"use client";

import { Account } from "@/lib/types";
import { toCsv } from "@/lib/csv";

const EXPORT_HEADERS = [
  "Account Name",
  "Tier",
  "Region",
  "Industry",
  "Delivery Lead",
  "Customer Success Manager",
  "Account Manager",
  "Platform ARR",
  "Voice ARR",
  "CPaaS ARR",
  "Platform + Voice ARR",
  "Total ARR",
  "Computed Health",
  "Relationship Health",
  "Delivery Health",
  "Containment %",
  "Consumption %",
  "Bot CSAT",
  "Renewal Date",
  "Days To Renewal",
  "Renewal Criticality",
  "Renewal Status",
  "Champion Status",
  "Expansion Stage",
  "Expansion Value",
  "Next Action",
  "Action Owner",
  "Action Due Date",
  "Account Review Updates",
  "SF Updates",
  "RAG",
  "RAG Comments",
  "Churn / Contraction",
  "Churn / Contraction Reasons",
  "Opportunity",
  "Pipeline H2 ($)",
];

function toRow(a: Account): (string | number)[] {
  return [
    a.accountName,
    a.tier,
    a.region,
    a.industry,
    a.deliveryLead,
    a.customerSuccess,
    a.proposedAM,
    a.platformArr,
    a.voiceArr,
    a.cpaasArr,
    a.arr,
    a.totalArr,
    a.computedHealth,
    a.manualHealthRelationship ?? "",
    a.manualHealthDelivery ?? "",
    Math.round(a.containmentPct),
    Math.round(a.consumptionPct),
    Math.round(a.botCsat),
    a.renewalDate ?? "",
    a.daysToRenewal ?? "",
    a.renewalCriticality,
    a.renewalStatus,
    a.championStatus,
    a.expansionStage,
    a.expansionValue,
    a.nextAction,
    a.actionOwner,
    a.actionDueDate ?? "",
    a.accountReviewUpdates.map((u) => (u.date ? `${u.date}: ${u.text}` : u.text)).join("\n"),
    a.sfUpdates,
    a.rag,
    a.ragComments,
    a.churnContraction,
    a.churnContractionReasons,
    a.opportunity,
    a.pipelineH2,
  ];
}

export default function ExportButton({ accounts }: { accounts: Account[] }) {
  const handleExport = () => {
    const csv = toCsv(EXPORT_HEADERS, accounts.map(toRow));
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `cs-account-review-${date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={handleExport}
      disabled={accounts.length === 0}
      className="rounded-md border border-border bg-panel px-3 py-1.5 text-sm text-text transition-colors hover:border-accent/60 disabled:opacity-50"
    >
      Export CSV
    </button>
  );
}
