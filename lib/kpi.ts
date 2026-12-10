import { arrForTypes } from "./arr";
import { Account, ArrType } from "./types";

export interface KpiSummary {
  bookArr: number;
  totalArr: number;
  /** "churn-tab": At Risk rows on the Churn/Potential Churn tab. "health": fallback, non-Green computed health. */
  arrAtRiskSource: "churn-tab" | "health";
  arrAtRisk: number;
  /** Fallback mode only: the Red share of arrAtRisk. */
  arrAtRiskRed: number;
  /** Churn-tab mode only. */
  arrAtRiskCount: number;
  churnedArr: number;
  renewal180Arr: number;
  renewal180Count: number;
  renewal180NotGreenArr: number;
  expansionPipeline: number;
}

/**
 * `useChurnTab` should be true when the churn tab was loaded (AccountsResponse.churn is set);
 * ARR at Risk then uses that tab's own ARR figures for its "At Risk" rows.
 */
export function computeKpis(accounts: Account[], arrTypes: ArrType[], useChurnTab = false): KpiSummary {
  let bookArr = 0;
  let totalArr = 0;
  let arrAtRisk = 0;
  let arrAtRiskRed = 0;
  let arrAtRiskCount = 0;
  let churnedArr = 0;
  let renewal180Arr = 0;
  let renewal180Count = 0;
  let renewal180NotGreenArr = 0;
  let expansionPipeline = 0;

  for (const a of accounts) {
    const arr = arrForTypes(a, arrTypes);
    bookArr += arr;
    totalArr += a.totalArr;
    if (useChurnTab) {
      if (a.churnWatch?.status === "At Risk") {
        arrAtRisk += arrForTypes(a.churnWatch, arrTypes);
        arrAtRiskCount += 1;
      } else if (a.churnWatch?.status === "Churn") {
        churnedArr += arrForTypes(a.churnWatch, arrTypes);
      }
    } else {
      if (a.computedHealth !== "Green") arrAtRisk += arr;
      if (a.computedHealth === "Red") arrAtRiskRed += arr;
    }
    if (a.isRenewal180) {
      renewal180Arr += arr;
      renewal180Count += 1;
      if (a.computedHealth !== "Green") renewal180NotGreenArr += arr;
    }
    if (a.expansionStage !== "None") expansionPipeline += a.expansionValue;
  }

  return {
    bookArr,
    totalArr,
    arrAtRiskSource: useChurnTab ? "churn-tab" : "health",
    arrAtRisk,
    arrAtRiskRed,
    arrAtRiskCount,
    churnedArr,
    renewal180Arr,
    renewal180Count,
    renewal180NotGreenArr,
    expansionPipeline,
  };
}
