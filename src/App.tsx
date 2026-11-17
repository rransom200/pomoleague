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

export default function App() {
  return (
    <>
      <nav>
        <Link to="/">Dashboard</Link> | <Link to="/login">Login</Link> | <Link to="/groups">Groups</Link> | <Link to="/history">History</Link> | <Link to="/profile">Profile</Link> | <Link to="/session/new">Start Session</Link> | <Link to="/signup">Sign Up</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/session/new" element={<SessionSetup />} />
        <Route path="/session" element={<ActiveSession />} />
        <Route path="/session/summary" element={<SessionSummary />} />
        <Route path="/groups/:groupId" element={<GroupLeaderboard />} />
        <Route path="/season" element={<SeasonResults />} />
        <Route path="/signup" element={<Signup />} />
      </Routes>
    </>
  );
}