import { describe, it, expect } from "vitest";
import { rankName, rpLabel, summaryMessage, sortByRank } from "../../lib/rank";

describe("rankName", () => {
  it("returns the first and last bronze subranks", () => {
    expect(rankName(0)).toBe("Bronze V");
    expect(rankName(4)).toBe("Bronze I");
  });

  it("moves to next rank after 5 subranks", () => {
    expect(rankName(5)).toBe("Silver V");
    expect(rankName(10)).toBe("Gold V");
  });

  it("returns last subrank before master", () => {
    expect(rankName(29)).toBe("Diamond I");
  });

  it("calls tier 30 master", () => {
    expect(rankName(30)).toBe("Master");
  });
});

describe("rpLabel", () => {
  it("Shows RP out of 100 below master", () => {
    expect(rpLabel(7, 30)).toBe("30 / 100 RP");
  });

  it("shows plain RP at master", () => {
    expect(rpLabel(30, 300)).toBe("300 RP");
  });
});

describe("summaryMessage", () => {
  it("congratulates a promotion", () => {
    expect(summaryMessage(false, 5, 6)).toContain("Promoted");
  });

  it("encourages after dropping a rank", () => {
    expect(summaryMessage(true, 5, 4)).toContain("Dropped");
  });

  it("notes a session ended early without a rank change", () => {
    expect(summaryMessage(true, 5, 5)).toContain("ended early");
  });

  it("praises a completed session without a rank change", () => {
    expect(summaryMessage(false, 5, 5)).toContain("complete");
  });
});

describe("sortByRank", () => {
  const players = [
    { tier: 5, rp: 10 },
    { tier: 7, rp: 0 },
    { tier: 5, rp: 80 },
  ];

  it("puts the higher tier first", () => {
    expect(sortByRank(players)[0]).toEqual({ tier: 7, rp: 0 });
  });

  it("breaks ties in the same tier by RP", () => {
    expect(sortByRank(players)).toEqual([
      { tier: 7, rp: 0 },
      { tier: 5, rp: 80 },
      { tier: 5, rp: 10 },
    ]);
  });

  it("doesn't change the original array", () => {
    sortByRank(players);
    expect(players).toEqual([
      { tier: 5, rp: 10 },
      { tier: 7, rp: 0 },
      { tier: 5, rp: 80 },
    ]);
  });
});
