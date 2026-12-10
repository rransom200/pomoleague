// Display helpers for ranks. Tiers 0-29 are Bronze V through Diamond I
// (five subranks per rank) and tier 30 is Master. The RP math itself lives in
// the database (apply_rp in the ranking migration), so clients can't change it.

const RANKS = ["Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond"];
const SUBRANKS = ["V", "IV", "III", "II", "I"];

// e.g. tier 7 -> "Silver III"
export function rankName(tier: number): string {
  if (tier >= 30) return "Master";
  return `${RANKS[Math.floor(tier / 5)]} ${SUBRANKS[tier % 5]}`;
}

export function rpLabel(tier: number, rp: number): string {
  return tier >= 30 ? `${rp} RP` : `${rp} / 100 RP`;
}

// Encouraging message for the summary screen, based on how the rank changed.
export function summaryMessage(
  quit: boolean,
  tierBefore: number,
  tierAfter: number,
): string {
  if (tierAfter > tierBefore)
    return `Promoted to ${rankName(tierAfter)}! Your focus is paying off.`;
  if (tierAfter < tierBefore)
    return `Dropped to ${rankName(tierAfter)}. One full session gets you climbing again.`;
  if (quit)
    return "Session ended early. Finish the next one to win that RP back.";
  return "Session complete. Nice work, keep it going!";
}

// Leaderboard order: higher tier first, then more RP.
export function sortByRank<T extends { tier: number; rp: number }>(
  players: T[],
): T[] {
  return [...players].sort((a, b) => b.tier - a.tier || b.rp - a.rp);
}
