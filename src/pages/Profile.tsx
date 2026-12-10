// Profile page: rank, stats and the full history of finished and quit sessions.

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useProfile } from "../lib/profile";
import { sessionStats, type SessionRecord } from "../lib/session";
import RankProgress from "../components/RankProgress";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function Profile() {
  const profile = useProfile();
  const [sessions, setSessions] = useState<SessionRecord[] | null>(null);

  useEffect(() => {
    supabase
      .from("sessions")
      .select("id, status, focus_minutes, rp_change, started_at")
      .neq("status", "active")
      .order("started_at", { ascending: false })
      .overrideTypes<SessionRecord[], { merge: false }>()
      .then(({ data }) => setSessions(data ?? []));
  }, []);

  if (!profile || !sessions) return null;
  const stats = sessionStats(sessions);

  return (
    <div>
      <h1>{profile.username}</h1>
      <RankProgress tier={profile.tier} rp={profile.rp} />

      <div className="stats">
        <div className="stat">
          <strong>{stats.completed}</strong>
          <span className="muted">Sessions completed</span>
        </div>
        <div className="stat">
          <strong>{stats.focusHours.toFixed(1)}</strong>
          <span className="muted">Hours focused</span>
        </div>
        <div className="stat">
          <strong>{stats.completionRate === null ? "—" : `${stats.completionRate}%`}</strong>
          <span className="muted">Finished, not quit</span>
        </div>
      </div>

      <h2>Session history</h2>
      {sessions.length === 0 ? (
        <p className="muted">No sessions yet. Your finished sessions will show up here.</p>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Length</th>
                <th>Result</th>
                <th>RP</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td>{formatDate(s.started_at)}</td>
                  <td>{s.focus_minutes} min</td>
                  <td>{s.status === "completed" ? "Completed" : "Ended early"}</td>
                  <td>
                    {s.rp_change > 0 ? "+" : ""}
                    {s.rp_change}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}