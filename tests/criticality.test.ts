import { describe, expect, it } from "vitest";
import { criticalityBand, criticalityRank } from "@/lib/format";

describe("criticalityBand", () => {
  it("reads the colour band from the start of the sheet label", () => {
    expect(criticalityBand("Red - Within 3 Months")).toBe("Red");
    expect(criticalityBand("Amber - 3 to 6 Months")).toBe("Amber");
    expect(criticalityBand("Green - Beyond 6 Months")).toBe("Green");
    expect(criticalityBand("Grey - Past Due")).toBe("Grey");
    expect(criticalityBand("gray-past due")).toBe("Grey");
  });

  it("returns null for labels without a band", () => {
    expect(criticalityBand("No Date")).toBeNull();
    expect(criticalityBand("")).toBeNull();
  });
});

describe("criticalityRank", () => {
  it("orders past due, then soonest renewals, then labels without a band", () => {
    const labels = ["No Date", "Green - Beyond 6 Months", "Red - Within 3 Months", "Grey - Past Due", "Amber - 3 to 6 Months"];
    const sorted = [...labels].sort((a, b) => criticalityRank(a) - criticalityRank(b));
    expect(sorted).toEqual([
      "Grey - Past Due",
      "Red - Within 3 Months",
      "Amber - 3 to 6 Months",
      "Green - Beyond 6 Months",
      "No Date",
    ]);
  });
});
