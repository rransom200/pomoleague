import { rankName, rpLabel } from "../lib/rank";

export default function RankProgress({ tier, rp }: { tier: number; rp: number }) {
  return (
    <div>
      <h2>{rankName(tier)}</h2>
      {tier < 30 && <progress value={rp} max={100} />}
      <p>{rpLabel(tier, rp)}</p>
    </div>
  );
}