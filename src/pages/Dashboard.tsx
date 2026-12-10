// Home page: the user's rank and the one-click 25-minute focus button.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useProfile } from "../lib/profile";
import { FOCUS_BLOCK } from "../lib/session";
import { startSession } from "../lib/startSession";
import RankProgress from "../components/RankProgress";

export default function Dashboard() {
  const { session } = useAuth();
  const profile = useProfile();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function startFocus() {
    if (!session) return;
    const error = await startSession(session.user.id, FOCUS_BLOCK);
    if (error) return setError(error);
    navigate("/session");
  }

  if (!profile) return null;

  return (
    <div>
      <h1>Ready to focus, {profile.username}</h1>
      <RankProgress tier={profile.tier} rp={profile.rp} />
      <div className="row">
        <button onClick={startFocus}>Start focus (25 min)</button>
        <Link to="/session/new" className="button secondary">
          Custom session
        </Link>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}