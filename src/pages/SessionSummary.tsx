// Shown after a session ends: RP change, rank progress, and an optional
// 5-minute break timer (kept in the browser only) before the next focus.

import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useProfile } from "../lib/profile";
import { summaryMessage } from "../lib/rank";
import { BREAK_MINUTES, FOCUS_BLOCK, formatTime } from "../lib/session";
import { startSession } from "../lib/startSession";
import RankProgress from "../components/RankProgress";

type SessionResult = { rp_change: number; tier_before: number; quit: boolean };

export default function SessionSummary() {
  const result = useLocation().state as SessionResult | null;
  const { session } = useAuth();
  const profile = useProfile();
  const navigate = useNavigate();
  const [breakEndsAt, setBreakEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (breakEndsAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [breakEndsAt]);

  function startBreak() {
    const start = Date.now();
    setNow(start);
    setBreakEndsAt(start + BREAK_MINUTES * 60_000);
  }

  async function startNextFocus() {
    if (!session) return;
    const error = await startSession(session.user.id, FOCUS_BLOCK);
    if (error) return setError(error);
    navigate("/session");
  }

  if (!result) return <Navigate to="/" replace />;
  if (!profile) return null;

  const breakLeftMs = breakEndsAt === null ? null : Math.max(0, breakEndsAt - now);

  return (
    <div className="narrow center">
      <p className="eyebrow">{result.quit ? "Session ended" : "Session complete"}</p>
      <p className="timer">
        {result.rp_change >= 0 ? "+" : ""}
        {result.rp_change} RP
      </p>
      <p>{summaryMessage(result.quit, result.tier_before, profile.tier)}</p>
      <RankProgress tier={profile.tier} rp={profile.rp} />

      {!result.quit && (
        <div className="card">
          <p className="eyebrow">Break</p>
          {breakLeftMs === null ? (
            <button className="secondary" onClick={startBreak}>
              Start {BREAK_MINUTES}-minute break
            </button>
          ) : breakLeftMs > 0 ? (
            <p className="timer">{formatTime(breakLeftMs)}</p>
          ) : (
            <p>Break's over. Ready for the next one?</p>
          )}
        </div>
      )}

      <div className="row">
        <button onClick={startNextFocus}>Start next focus</button>
        <Link to="/" className="button secondary">
          Dashboard
        </Link>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}