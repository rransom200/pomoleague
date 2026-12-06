import { describe, it, expect } from "vitest";
import { rankName, rpLabel, summaryMessage, sortByRank } from "./rank";

describe("rankName", () => {
  it("names the subranks within a rank", () => {
    expect(rankName(0)).toBe("Bronze V");
    expect(rankName(4)).toBe("Bronze I");
    expect(rankName(5)).toBe("Silver V");
    expect(rankName(29)).toBe("Diamond I");
  });

  it("names Master without a subrank", () => {
    expect(rankName(30)).toBe("Master");
  });
});

describe("rpLabel", () => {
  it("shows progress out of 100 below Master", () => {
    expect(rpLabel(12, 30)).toBe("30 / 100 RP");
    expect(rpLabel(30, 140)).toBe("140 RP");
  });
});

describe("summaryMessage", () => {
  it("celebrates a promotion", () => {
    expect(summaryMessage(false, 2, 3)).toContain("Promoted to Bronze II");
  });

  it("explains a drop", () => {
    expect(summaryMessage(true, 5, 4)).toContain("Dropped to Bronze I");
  });

  it("separates finishing from quitting", () => {
    expect(summaryMessage(false, 2, 2)).toContain("Session complete");
    expect(summaryMessage(true, 2, 2)).toContain("ended early");
  });
});

describe("sortByRank", () => {
  it("orders by tier, then RP", () => {
    const players = [
      { name: "a", tier: 3, rp: 10 },
      { name: "b", tier: 5, rp: 0 },
      { name: "c", tier: 3, rp: 90 },
    ];
    expect(sortByRank(players).map((p) => p.name)).toEqual(["b", "c", "a"]);
  });
});
