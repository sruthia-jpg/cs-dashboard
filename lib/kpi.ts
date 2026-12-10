import { arrForTypes } from "./arr";
import { Account, ArrType } from "./types";

export interface KpiSummary {
  bookArr: number;
  totalArr: number;
  arrAtRisk: number;
  arrAtRiskRed: number;
  renewal180Arr: number;
  renewal180Count: number;
  renewal180NotGreenArr: number;
  expansionPipeline: number;
}

export function computeKpis(accounts: Account[], arrTypes: ArrType[]): KpiSummary {
  let bookArr = 0;
  let totalArr = 0;
  let arrAtRisk = 0;
  let arrAtRiskRed = 0;
  let renewal180Arr = 0;
  let renewal180Count = 0;
  let renewal180NotGreenArr = 0;
  let expansionPipeline = 0;

  for (const a of accounts) {
    const arr = arrForTypes(a, arrTypes);
    bookArr += arr;
    totalArr += a.totalArr;
    if (a.computedHealth !== "Green") arrAtRisk += arr;
    if (a.computedHealth === "Red") arrAtRiskRed += arr;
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
    arrAtRisk,
    arrAtRiskRed,
    renewal180Arr,
    renewal180Count,
    renewal180NotGreenArr,
    expansionPipeline,
  };
}
