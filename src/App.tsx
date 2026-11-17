import { useEffect, useState } from "react";
import { Routes, Route, Link } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Groups from "./pages/Groups";
import History from "./pages/History";
import Profile from "./pages/Profile";
import SessionSetup from "./pages/SessionSetup";
import ActiveSession from "./pages/ActiveSession";
import SessionSummary from "./pages/SessionSummary";
import GroupLeaderboard from "./pages/GroupLeaderboard";
import SeasonResults from "./pages/SeasonResults";
import Signup from "./pages/Signup";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./lib/auth";
import { supabase } from "./lib/supabase";

export default function App() {
  const { session } = useAuth();
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    supabase
      .from("profiles")
      .select("username")
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => setUsername(data?.username ?? null));
  }, [session]);

  return (
    <>
      <nav>
        {session ? (
          <>
            <Link to="/">Dashboard</Link> | <Link to="/session/new">Start Session</Link> |{" "}
            <Link to="/groups">Groups</Link> | <Link to="/history">History</Link> |{" "}
            <Link to="/profile">Profile</Link> | <span>{username}</span>{" "}
            <button onClick={() => supabase.auth.signOut()}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link> | <Link to="/signup">Sign Up</Link>
          </>
        )}
      </nav>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/history" element={<History />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/session/new" element={<SessionSetup />} />
          <Route path="/session" element={<ActiveSession />} />
          <Route path="/session/summary" element={<SessionSummary />} />
          <Route path="/groups/:groupId" element={<GroupLeaderboard />} />
          <Route path="/season" element={<SeasonResults />} />
        </Route>
      </Routes>
    </>
  );
}