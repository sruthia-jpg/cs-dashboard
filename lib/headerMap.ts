/**
 * Maps sheet column headers to canonical field keys, matching
 * case/punctuation-insensitively (e.g. "ARR ($)" -> "arr", "Customer Success" -> "customerSuccess").
 */

export type FieldKey =
  | "accountId"
  | "accountName"
  | "region"
  | "industry"
  | "tier"
  | "deliveryLead"
  | "customerSuccess"
  | "proposedAM"
  | "arr"
  | "platformArr"
  | "voiceArr"
  | "cpaasArr"
  | "contractStart"
  | "renewalDate"
  | "lastEbrDate"
  | "actionDueDate"
  | "renewalStatus"
  | "renewalCriticality"
  | "paymentStatus"
  | "committedConversations"
  | "consumedConversations"
  | "containmentPct"
  | "botCsat"
  | "liveUseCases"
  | "contractedUseCases"
  | "channelsLive"
  | "primaryUseCase"
  | "championStatus"
  | "execSponsorEngaged"
  | "keyStakeholders"
  | "healthReason"
  | "internalBlockers"
  | "externalBlockers"
  | "nextAction"
  | "actionOwner"
  | "relationshipHealth"
  | "deliveryHealth"
  | "expansionStage"
  | "expansionValue"
  | "totalArr"
  | "churned"
  | "accountReviewUpdates"
  | "sfUpdates"
  | "rag"
  | "ragComments"
  | "churnContraction"
  | "churnContractionReasons"
  | "opportunity"
  | "pipelineH2";

/** Lowercase, strip everything but letters/digits, so "ARR ($)" and "arr" collide. */
export function normalizeHeader(header: string): string {
  return header
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** Normalized alias -> canonical field key. Order doesn't matter; keys are pre-normalized. */
const ALIASES: Record<string, FieldKey> = {
  accountid: "accountId",
  id: "accountId",
  customerid: "accountId",
  accountname: "accountName",
  accounts: "accountName",
  account: "accountName",
  customer: "accountName",
  customername: "accountName",
  region: "region",
  industry: "industry",
  vertical: "industry",
  tier: "tier",
  deliverylead: "deliveryLead",
  customersuccess: "customerSuccess",
  customersuccessmanager: "customerSuccess",
  csm: "customerSuccess",
  proposedam: "proposedAM",
  // The sheet renamed "Proposed AM" to "Account Manager"; "Prev AM Mapping" is deliberately unmapped.
  accountmanager: "proposedAM",
  am: "proposedAM",
  arr: "arr",
  arrusd: "arr",
  platformvoice: "arr",
  platform: "platformArr",
  platformarr: "platformArr",
  voice: "voiceArr",
  voicearr: "voiceArr",
  cpaas: "cpaasArr",
  cpaasarr: "cpaasArr",
  totalarr: "totalArr",
  contractstart: "contractStart",
  contractstartdate: "contractStart",
  renewaldate: "renewalDate",
  renewal: "renewalDate",
  lastebrdate: "lastEbrDate",
  lastebr: "lastEbrDate",
  actionduedate: "actionDueDate",
  duedate: "actionDueDate",
  renewalstatus: "renewalStatus",
  renewalcriticality: "renewalCriticality",
  criticality: "renewalCriticality",
  status: "renewalStatus",
  paymentstatus: "paymentStatus",
  committedconversations: "committedConversations",
  consumedconversations: "consumedConversations",
  containmentpct: "containmentPct",
  containment: "containmentPct",
  botcsat: "botCsat",
  csat: "botCsat",
  liveusecases: "liveUseCases",
  contractedusecases: "contractedUseCases",
  channelslive: "channelsLive",
  primaryusecase: "primaryUseCase",
  championstatus: "championStatus",
  execsponsorengaged: "execSponsorEngaged",
  execsponsor: "execSponsorEngaged",
  keystakeholders: "keyStakeholders",
  healthreason: "healthReason",
  internalblockers: "internalBlockers",
  externalblockers: "externalBlockers",
  nextaction: "nextAction",
  actionowner: "actionOwner",
  relationshiphealth: "relationshipHealth",
  deliveryhealth: "deliveryHealth",
  // Legacy single-column health (e.g. sample data's "Health"/"RAG Stats") maps to Relationship Health.
  health: "relationshipHealth",
  ragstats: "relationshipHealth",
  expansionstage: "expansionStage",
  expansionvalue: "expansionValue",
  potentialarrexpansion: "expansionValue",
  churned: "churned",
  primarytopusecases: "primaryUseCase",
  lastmbrqbr: "lastEbrDate",
  internalblockerschallenges: "internalBlockers",
  externalblockerschallenges: "externalBlockers",
  nextstepsactionitems: "nextAction",
  accountreviewupdates: "accountReviewUpdates",
  sfupdates: "sfUpdates",
  salesforceupdates: "sfUpdates",
  rag: "rag",
  ragcomments: "ragComments",
  churncontraction: "churnContraction",
  churncontractionreasons: "churnContractionReasons",
  opportunity: "opportunity",
  pipelineh2: "pipelineH2",
};

/**
 * Normalized-prefix fallbacks, checked only when no exact alias matches. Used for headers that
 * carry extra free-text (e.g. a manually dated "RAG Comments (As of 12th Aug)") that would
 * otherwise break an exact match every time that suffix is edited.
 */
const PREFIX_ALIASES: ReadonlyArray<readonly [string, FieldKey]> = [["ragcomments", "ragComments"]];

/**
 * Fields where the *last* matching column should win instead of the first — used when a sheet
 * legitimately has more than one column with the same name and the later one is the real source
 * (e.g. two "Opportunity" columns, where the one grouped with Churn/Contraction and Pipeline H2
 * is the one that actually feeds this field).
 */
const LAST_MATCH_WINS: ReadonlySet<FieldKey> = new Set(["opportunity"]);

/**
 * Given the sheet's header row, returns a map of field key -> column index.
 * Headers that don't match any known alias are silently ignored.
 */
export function mapHeaders(headers: string[]): Partial<Record<FieldKey, number>> {
  const result: Partial<Record<FieldKey, number>> = {};
  headers.forEach((raw, index) => {
    const normalized = normalizeHeader(raw);
    const field = ALIASES[normalized] ?? PREFIX_ALIASES.find(([prefix]) => normalized.startsWith(prefix))?.[1];
    if (!field) return;
    if (LAST_MATCH_WINS.has(field) || result[field] === undefined) {
      result[field] = index;
    }
  });
  return result;
}
