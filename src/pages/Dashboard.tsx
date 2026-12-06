import { Link } from "react-router-dom";
import { useProfile } from "../lib/profile";
import RankProgress from "../components/RankProgress";

export default function Dashboard() {
  const profile = useProfile();
  if (!profile) return null;

  return (
    <div>
      <h1>Welcome back, {profile.username}</h1>
      <RankProgress tier={profile.tier} rp={profile.rp} />
      <Link to="/session/new">Start a Session</Link>
    </div>
  );
}