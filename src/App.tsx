import { Routes, Route, Link, NavLink } from "react-router-dom";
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
import ThemeToggle from "./components/ThemeToggle";
import { useAuth } from "./lib/auth";
import { useProfile } from "./lib/profile";
import { supabase } from "./lib/supabase";

export default function App() {
  const { session } = useAuth();
  const profile = useProfile();

  return (
    <>
      <nav className="topbar">
        <Link to="/" className="brand">
          PomoLeague
        </Link>
        {session && (
          <div className="links">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/session/new">Start Session</NavLink>
            <NavLink to="/groups">Groups</NavLink>
            <NavLink to="/history">History</NavLink>
            <NavLink to="/profile">Profile</NavLink>
          </div>
        )}
        <div className="account">
          {session ? (
            <>
              <span className="muted">{profile?.username}</span>
              <button className="secondary" onClick={() => supabase.auth.signOut()}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/signup">Sign up</NavLink>
            </>
          )}
          <ThemeToggle />
        </div>
      </nav>
      <main className="container">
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
      </main>
    </>
  );
}