import { Link, Navigate, useLocation } from "react-router-dom";
import { useProfile } from "../lib/profile";
import { summaryMessage } from "../lib/rank";
import RankProgress from "../components/RankProgress";

type SessionResult = { rp_change: number; tier_before: number; quit: boolean };

export default function SessionSummary() {
  const result = useLocation().state as SessionResult | null;
  const profile = useProfile();

  if (!result) return <Navigate to="/" replace />;
  if (!profile) return null;

  return (
    <div>
      <h1>{result.quit ? "Session Ended" : "Session Complete"}</h1>
      <p>
        {result.rp_change >= 0 ? "+" : ""}
        {result.rp_change} RP
      </p>
      <p>{summaryMessage(result.quit, result.tier_before, profile.tier)}</p>
      <RankProgress tier={profile.tier} rp={profile.rp} />
      <Link to="/session/new">Start Another Session</Link> | <Link to="/">Back to Dashboard</Link>
    </div>
  );
}