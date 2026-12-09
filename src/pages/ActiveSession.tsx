// The running session screen: timer, breaks and ending the session.
// The server decides every RP result; this page only displays it.

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { breakBank, formatTime, getTimerState, type Break } from "../lib/session";
import { useProfile } from "../lib/profile";
import { rankName } from "../lib/rank";

type ActiveSessionRow = {
  focus_minutes: number;
  break_every: number;
  break_minutes: number;
  started_at: string;
  session_breaks: Break[];
};

// Loads the user's active session with its breaks (row level security limits it to their own).
function fetchActiveSession() {
  return supabase
    .from("sessions")
    .select("focus_minutes, break_every, break_minutes, started_at, session_breaks(started_at, ended_at)")
    .eq("status", "active")
    .maybeSingle<ActiveSessionRow>();
}

export default function ActiveSession() {
  const navigate = useNavigate();
  const [session, setSession] = useState<ActiveSessionRow | null | undefined>(undefined);
  const [now, setNow] = useState(0);
  const [penalty, setPenalty] = useState<number | null>(null);
  const [error, setError] = useState("");
  const profile = useProfile();
  const [reward, setReward] = useState<number | null>(null);

  // Load the session and its RP reward, then redraw the timer every second.
  useEffect(() => {
    fetchActiveSession().then(({ data }) => {
      setSession(data);
      setNow(Date.now());
    });
    supabase.rpc("session_reward").then(({ data }) => setReward(data));
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  async function toggleBreak(onBreak: boolean) {
    setError("");
    const { error } = await supabase.rpc(onBreak ? "end_break" : "start_break");
    if (error) return setError(error.message);
    const { data } = await fetchActiveSession();
    setSession(data);
  }

  // Asks the server what quitting would cost, so the warning shows the real number.
  async function confirmEndEarly() {
    setError("");
    const { data, error } = await supabase.rpc("quit_penalty");
    if (error) return setError(error.message);
    setPenalty(data);
  }

  // The server checks the time and updates the rank, then the summary shows the result.
  async function endSession(quit: boolean) {
    setError("");
    const { data, error } = await supabase.rpc("end_session", { quit });
    if (error) return setError(error.message);
    navigate("/session/summary", { state: { ...data, quit } });
  }

  if (session === undefined) return null;
  if (!session)
    return (
      <div className="center">
        <p>No session running.</p>
        <Link to="/" className="button">
          Back to Dashboard
        </Link>
      </div>
    );

  const schedule = {
    focusMinutes: session.focus_minutes,
    breakEvery: session.break_every,
    breakMinutes: session.break_minutes,
  };
  const timer = getTimerState(schedule, session.started_at, session.session_breaks, now);
  const focusMs = schedule.focusMinutes * 60_000;
  const hasBreaks = breakBank(schedule) > 0;

  return (
    <div className="narrow center">
      <p className="eyebrow">{timer.onBreak ? "On break" : "Focus"}</p>
      <p className="timer">{formatTime(timer.focusLeftMs)}</p>
      <progress value={focusMs - timer.focusLeftMs} max={focusMs} />
      {profile && reward !== null && (
        <p className="muted">
          {rankName(profile.tier)} · Complete for +{reward} RP
        </p>
      )}

      {hasBreaks && (
        <p className="muted">
          {!timer.onBreak && timer.nextBreakInMs !== null && `Next break in ${formatTime(timer.nextBreakInMs)} · `}
          {timer.breakLeftMs >= 0
            ? `${formatTime(timer.breakLeftMs)} of break left`
            : `Over break by ${formatTime(-timer.breakLeftMs)}`}
        </p>
      )}

      {timer.done ? (
        <button className="full" onClick={() => endSession(false)}>
          Finish session
        </button>
      ) : penalty === null ? (
        <div className="row">
          {hasBreaks && (
            <button
              className="secondary"
              onClick={() => toggleBreak(timer.onBreak)}
              disabled={!timer.onBreak && timer.breakLeftMs <= 0}
            >
              {timer.onBreak ? "End break" : "Take break"}
            </button>
          )}
          <button className="secondary" onClick={confirmEndEarly}>
            End early
          </button>
        </div>
      ) : (
        <div className="card">
          <p>
            Ending now costs <strong>{penalty} RP</strong>.
          </p>
          <div className="row">
            <button onClick={() => setPenalty(null)}>Keep going</button>
            <button className="danger" onClick={() => endSession(true)}>
              End session
            </button>
          </div>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}