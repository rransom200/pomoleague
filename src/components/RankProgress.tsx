// Card with the user's rank and progress toward the next subrank.
// Master (tier 30) has no next rank, so it shows RP without a bar.

import { rankName, rpLabel } from "../lib/rank";

export default function RankProgress({ tier, rp }: { tier: number; rp: number }) {
  return (
    <div className="card">
      <p className="eyebrow">Your rank</p>
      <h2>{rankName(tier)}</h2>
      {tier < 30 && <progress value={rp} max={100} />}
      <p className="muted">{rpLabel(tier, rp)}</p>
    </div>
  );
}