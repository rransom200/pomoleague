import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { formatTime, getTimerState, type Break } from "../lib/session";

type ActiveSessionRow = {
  focus_minutes: number;
  break_every: number;
  break_minutes: number;
  started_at: string;
  session_breaks: Break[];
};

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

  useEffect(() => {
    fetchActiveSession().then(({ data }) => {
      setSession(data);
      setNow(Date.now());
    });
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

  async function confirmEndEarly() {
    setError("");
    const { data, error } = await supabase.rpc("quit_penalty");
    if (error) return setError(error.message);
    setPenalty(data);
  }

  async function endSession(quit: boolean) {
    setError("");
    const { data, error } = await supabase.rpc("end_session", { quit });
    if (error) return setError(error.message);
    navigate("/session/summary", { state: { ...data, quit } });
  }

  if (session === undefined) return null;
  if (!session)
    return (
      <p>
        No session running. <Link to="/session/new">Start one</Link>
      </p>
    );

  const timer = getTimerState(
    { focusMinutes: session.focus_minutes, breakEvery: session.break_every, breakMinutes: session.break_minutes },
    session.started_at,
    session.session_breaks,
    now
  );

  return (
    <div>
      <h1>{timer.onBreak ? "On Break" : "Focus"}</h1>
      <p>Focus time left: {formatTime(timer.focusLeftMs)}</p>
      {!timer.onBreak && timer.nextBreakInMs !== null && <p>Next break in: {formatTime(timer.nextBreakInMs)}</p>}
      <p>
        {timer.breakLeftMs >= 0
          ? `Break time left: ${formatTime(timer.breakLeftMs)}`
          : `Over break by: ${formatTime(-timer.breakLeftMs)}`}
      </p>

      {timer.done ? (
        <button onClick={() => endSession(false)}>Finish Session</button>
      ) : (
        <>
          <button onClick={() => toggleBreak(timer.onBreak)} disabled={!timer.onBreak && timer.breakLeftMs <= 0}>
            {timer.onBreak ? "End Break" : "Take Break"}
          </button>
          {penalty === null ? (
            <button onClick={confirmEndEarly}>End Early</button>
          ) : (
            <div>
              <p>Ending now costs {penalty} RP.</p>
              <button onClick={() => setPenalty(null)}>Keep Going</button>
              <button onClick={() => endSession(true)}>End Session</button>
            </div>
          )}
        </>
      )}
      {error && <p>{error}</p>}
    </div>
  );
}