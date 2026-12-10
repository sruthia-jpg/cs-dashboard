import { describe, expect, it } from "vitest";
import { mapHeaders, normalizeHeader } from "@/lib/headerMap";
import { mapRows } from "@/lib/mapRow";

describe("normalizeHeader", () => {
  it("lowercases and strips punctuation/spaces", () => {
    expect(normalizeHeader("ARR ($)")).toBe("arr");
    expect(normalizeHeader("CSM Owner")).toBe("csmowner");
    expect(normalizeHeader("Containment %")).toBe("containment");
    expect(normalizeHeader("  Account   Name ")).toBe("accountname");
  });
});

describe("mapHeaders", () => {
  it("maps known aliases regardless of case/punctuation", () => {
    const headers = ["Account ID", "Account Name", "ARR ($)", "Customer Success", "Containment %"];
    const map = mapHeaders(headers);
    expect(map.accountId).toBe(0);
    expect(map.accountName).toBe(1);
    expect(map.arr).toBe(2);
    expect(map.customerSuccess).toBe(3);
    expect(map.containmentPct).toBe(4);
  });

  it("ignores unknown headers", () => {
    const map = mapHeaders(["Some Random Column"]);
    expect(Object.keys(map)).toHaveLength(0);
  });

  it("maps a bare Status column to renewalStatus", () => {
    const map = mapHeaders(["Account Name", "Status"]);
    expect(map.renewalStatus).toBe(1);
  });

  it("maps Vertical to industry", () => {
    const map = mapHeaders(["Account Name", "Vertical"]);
    expect(map.industry).toBe(1);
  });

  it("matches a RAG Comments header even with a trailing dated suffix", () => {
    const map = mapHeaders(["RAG", "RAG Comments (As of 12th Aug)"]);
    expect(map.ragComments).toBe(1);
  });

  it("prefers the later column when a field name appears twice, for fields in LAST_MATCH_WINS (e.g. Opportunity)", () => {
    const map = mapHeaders(["Opportunity", "Churn / Contraction", "Opportunity", "Pipeline H2 ($)"]);
    expect(map.opportunity).toBe(2);
  });

  it("still prefers the first column for fields not in LAST_MATCH_WINS", () => {
    const map = mapHeaders(["Account Name", "Accounts"]);
    expect(map.accountName).toBe(0);
  });
});

describe("mapRows", () => {
  const headers = ["Account ID", "Account Name", "ARR ($)", "Tier", "Renewal Status"];

  it("falls back accountId to accountName when accountId column is blank", () => {
    const { rows } = mapRows(headers, [["", "Acme Corp", "$120,000", "Growth", "Committed"]]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.accountId).toBe("Acme Corp");
    expect(rows[0]?.arr).toBe(120000);
  });

  it("skips rows missing both accountId and accountName, counting them", () => {
    const { rows, skippedCount, skippedReasons } = mapRows(headers, [
      ["", "", "$1,000", "Growth", "Committed"],
      ["ACC-1", "Acme", "$1,000", "Growth", "Committed"],
    ]);
    expect(rows).toHaveLength(1);
    expect(skippedCount).toBe(1);
    expect(skippedReasons[0]).toMatch(/Row 2/);
  });

  it("skips fully blank rows without counting them as diagnostics", () => {
    const { rows, skippedCount } = mapRows(headers, [
      ["", "", "", "", ""],
      ["ACC-1", "Acme", "$1,000", "Growth", "Committed"],
    ]);
    expect(rows).toHaveLength(1);
    expect(skippedCount).toBe(0);
  });

  it("defaults unparseable enum values to a sensible fallback", () => {
    const { rows } = mapRows(headers, [["ACC-1", "Acme", "$1,000", "Bogus Tier", "Bogus Status"]]);
    expect(rows[0]?.tier).toBe("Silver");
    expect(rows[0]?.renewalStatus).toBe("Active");
  });

  it("maps Account Manager / Customer Success Manager to the Proposed AM / Customer Success fields", () => {
    const renamed = ["Account Name", "Prev AM Mapping", "Account Manager", "Account Manager Email ID", "Customer Success Manager", "CSM Email ID"];
    const { rows } = mapRows(renamed, [["Acme", "Old AM", "Sagar Gajre", "sagar.g@yellow.ai", "Hiren K", "hiren@yellow.ai"]]);
    expect(rows[0]?.proposedAM).toBe("Sagar Gajre");
    expect(rows[0]?.customerSuccess).toBe("Hiren K");
  });

  it("maps Renewal Criticality verbatim", () => {
    const withCriticality = ["Account Name", "Renewal Date", "Renewal Criticality"];
    const { rows } = mapRows(withCriticality, [["Acme", "10 Sep 2029", "Amber - 3 to 6 Months"]]);
    expect(rows[0]?.renewalDate).toBe("2029-09-10");
    expect(rows[0]?.renewalCriticality).toBe("Amber - 3 to 6 Months");
  });

  it("flags payment status matching /late/i", () => {
    const withPayment = ["Account ID", "Account Name", "Payment Status"];
    const { rows } = mapRows(withPayment, [["ACC-1", "Acme", "Late - 45 days"]]);
    expect(rows[0]?.paymentLate).toBe(true);
  });
});
