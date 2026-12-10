import { describe, expect, it } from "vitest";
import { attachChurnWatch, parseChurnTable } from "@/lib/churnSheet";
import { computeKpis } from "@/lib/kpi";
import { Account } from "@/lib/types";

const header = ["Account Name", "Customer ID", "Status", "Tier", "Platform", "Voice", "CPaaS", "Platform + Voice", "Total ARR", "Churn/ Contraction Value"];

const table = {
  header,
  rows: [
    ["TTK Prestige Ltd", "CUS-TTKP-000303", "At Risk", "Gold", "$40,000", "$0", "$24,159", "$40,000", "$64,159"],
    ["Titan Company", "CUS-Tita-000809", "Churn", "Platinum", "$86,061", "$0", "$71", "$86,061", "$86,132", "$86,132"],
    ["Renamed Co", "CUS-NAME-1", "At Risk", "Silver", "$1,000", "$0", "$0", "$1,000", "$1,000"],
    ["Orphan Ltd", "CUS-NONE-9", "At Risk", "Silver", "$5", "$0", "$0", "$5", "$5"],
    // totals row at the bottom of the tab
    ["", "", "", "", "", "", "", "", "", "$150,770"],
  ],
};

function account(accountId: string, accountName: string, totalArr: number): Account {
  return { accountId, accountName, totalArr, platformArr: 0, voiceArr: 0, cpaasArr: 0, arr: 0, churnWatch: null } as unknown as Account;
}

describe("parseChurnTable", () => {
  it("reads status and the tab's own ARR figures, skipping the totals row", () => {
    const entries = parseChurnTable(table);
    expect(entries).toHaveLength(4);
    expect(entries[0]).toMatchObject({ accountId: "CUS-TTKP-000303", status: "At Risk", platformArr: 40000, cpaasArr: 24159, totalArr: 64159 });
    expect(entries[1]?.status).toBe("Churn");
  });
});

describe("attachChurnWatch", () => {
  const accounts = [
    account("CUS-TTKP-000303", "TTK Prestige Ltd", 179020),
    account("CUS-Tita-000809", "Titan Company", 75002),
    account("CUS-OTHER-ID", "Renamed Co", 1000),
    account("CUS-SAFE-1", "Healthy Inc", 500),
  ];

  it("matches by Customer ID, falls back to name, and reports unmatched rows", () => {
    const { accounts: out, unmatched } = attachChurnWatch(accounts, parseChurnTable(table));
    expect(out[0]?.churnWatch?.status).toBe("At Risk");
    expect(out[1]?.churnWatch?.status).toBe("Churn");
    expect(out[2]?.churnWatch?.status).toBe("At Risk");
    expect(out[3]?.churnWatch).toBeNull();
    expect(unmatched).toEqual(["Orphan Ltd"]);
  });

  it("feeds ARR at Risk from the churn tab's ARR, not the master tab's", () => {
    const { accounts: out } = attachChurnWatch(accounts, parseChurnTable(table));
    const kpi = computeKpis(out, ["Total ARR"], true);
    expect(kpi.arrAtRiskSource).toBe("churn-tab");
    expect(kpi.arrAtRisk).toBe(64159 + 1000);
    expect(kpi.arrAtRiskCount).toBe(2);
    expect(kpi.churnedArr).toBe(86132);

    const platformOnly = computeKpis(out, ["Platform"], true);
    expect(platformOnly.arrAtRisk).toBe(40000 + 1000);
  });
});
