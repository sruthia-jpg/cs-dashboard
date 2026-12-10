import { AccountRaw, ArrType } from "./types";

export const ARR_TYPES: ArrType[] = ["Platform", "Voice", "CPaaS", "Total ARR"];

const SHORT_LABELS: Record<ArrType, string> = {
  Platform: "Platform",
  Voice: "Voice",
  CPaaS: "CPaaS",
  "Total ARR": "Total",
};

/** Builds a combined title like "Platform + CPaaS ARR" from the selected types, in canonical order. */
export function arrTypesLabel(types: readonly ArrType[]): string {
  const ordered = ARR_TYPES.filter((t) => types.includes(t));
  if (ordered.length === 0) return "ARR";
  return `${ordered.map((t) => SHORT_LABELS[t]).join(" + ")} ARR`;
}

/** Sums the account's value across every selected ARR type. */
export function arrForTypes(
  a: Pick<AccountRaw, "platformArr" | "voiceArr" | "cpaasArr" | "totalArr">,
  types: readonly ArrType[]
): number {
  let sum = 0;
  for (const t of types) {
    switch (t) {
      case "Platform":
        sum += a.platformArr;
        break;
      case "Voice":
        sum += a.voiceArr;
        break;
      case "CPaaS":
        sum += a.cpaasArr;
        break;
      case "Total ARR":
        sum += a.totalArr;
        break;
    }
  }
  return sum;
}
