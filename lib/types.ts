export type Tier = "Platinum" | "Gold" | "Silver" | "DEAD";

export type ArrType = "Platform" | "Voice" | "CPaaS" | "Total ARR";

export type RenewalStatus = "Active" | "Churned";

/** Colour band of the sheet's "Renewal Criticality" label, e.g. "Red - Within 3 Months" -> "Red". */
export type CriticalityBand = "Grey" | "Red" | "Amber" | "Green";

export type ChampionStatus = "Active" | "At Risk" | "Departed";

export type Health = "Green" | "Amber" | "Red";

export type ExpansionStage = "None" | "Identified" | "Qualified" | "Proposed";

/** One dated line from a free-text update log cell, e.g. "2026-09-01: Did a QBR." */
export interface DatedUpdate {
  date: string | null;
  text: string;
}

/** Raw parsed record, straight off the sheet row, before computed fields. */
export interface AccountRaw {
  accountId: string;
  accountName: string;
  region: string;
  industry: string;
  tier: Tier;
  deliveryLead: string;
  customerSuccess: string;
  proposedAM: string;
  /** Platform + Voice ARR — one of the four selectable ARR types. */
  arr: number;
  platformArr: number;
  voiceArr: number;
  cpaasArr: number;
  /** Total ARR (Platform + Voice + CPaaS), shown alongside but not one of the selectable ARR types. */
  totalArr: number;
  contractStart: string | null;
  renewalDate: string | null;
  lastEbrDate: string | null;
  actionDueDate: string | null;
  renewalStatus: RenewalStatus;
  /** Sheet's own "Renewal Criticality" label, verbatim (e.g. "Amber - 3 to 6 Months", "No Date"). */
  renewalCriticality: string;
  paymentStatus: string;
  paymentLate: boolean;
  committedConversations: number;
  consumedConversations: number;
  containmentPct: number;
  botCsat: number;
  liveUseCases: number;
  contractedUseCases: number;
  channelsLive: number;
  primaryUseCase: string;
  championStatus: ChampionStatus;
  execSponsorEngaged: boolean;
  keyStakeholders: string;
  healthReason: string;
  internalBlockers: string;
  externalBlockers: string;
  nextAction: string;
  actionOwner: string;
  manualHealthRelationship: Health | null;
  manualHealthDelivery: Health | null;
  expansionStage: ExpansionStage;
  expansionValue: number;
  churned: boolean;
  /** Dated log of account review notes, most recent entry first. */
  accountReviewUpdates: DatedUpdate[];
  sfUpdates: string;
  /** Standalone RAG assessment from the account review process, independent of computedHealth. */
  rag: Health;
  ragComments: string;
  churnContraction: string;
  churnContractionReasons: string;
  opportunity: string;
  pipelineH2: number;
  /** 1-indexed row number in the source sheet, for the "Open in Sheet" deep link. */
  rowIndex: number;
}

/** Fields computed server-side from AccountRaw. */
export interface AccountComputed {
  consumptionPct: number;
  daysToRenewal: number | null;
  isRenewal90: boolean;
  isRenewal180: boolean;
  computedHealth: Health;
  computedHealthScore: number;
  healthOverridden: boolean;
}

export type ChurnWatchStatus = "At Risk" | "Churn";

/**
 * An account's row on the "Churn/Potential Churn" tab. ARR figures are that tab's own,
 * which can differ from the master tab's — the ARR at Risk KPI uses these.
 */
export interface ChurnWatch {
  status: ChurnWatchStatus;
  platformArr: number;
  voiceArr: number;
  cpaasArr: number;
  totalArr: number;
}

export type Account = AccountRaw & AccountComputed & { churnWatch: ChurnWatch | null };

export interface ParseDiagnostics {
  totalRows: number;
  parsedRows: number;
  skippedRows: number;
  skippedReasons: string[];
}

export interface AccountsResponse {
  accounts: Account[];
  diagnostics: ParseDiagnostics;
  source: "sheet" | "sample" | "stale-cache";
  fetchedAt: string;
  stale?: boolean;
  staleReason?: string;
  /** Present only in "sheet"/"stale-cache" mode; used to build "Open in Sheet" deep links. */
  sheetId?: string;
  sheetTab?: string;
  /** Present only when the churn tab was read; absent means ARR at Risk falls back to computed health. */
  churn?: ChurnLoadResult;
}

export interface ChurnLoadResult {
  tab: string;
  /** Churn-tab rows that couldn't be matched to any account by Customer ID or name. */
  unmatched: string[];
}
