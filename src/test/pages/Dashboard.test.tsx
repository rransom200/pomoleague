import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { AuthContext } from "../../lib/auth";
import { FOCUS_BLOCK } from "../../lib/session";
import Dashboard from "../../pages/Dashboard";

const { useProfile, startSession } = vi.hoisted(() => ({ useProfile: vi.fn(), startSession: vi.fn() }));
vi.mock("../../lib/profile", () => ({ useProfile }));
vi.mock("../../lib/startSession", () => ({ startSession }));

// Dashboard at / with a logged in user and session page to see navigation
function renderDashboard() {
  const session = { user: { id: "user-1" } } as Session;
  render(
    <AuthContext.Provider value={{ session, loading: false }}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/session" element={<p>Session page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("Dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProfile.mockReturnValue({ username: "test", tier: 7, rp: 40 });
  });

  it("shows nothing while the profile is loading", () => {
    useProfile.mockReturnValue(null);
    renderDashboard();

    expect(screen.queryByText(/Welcome back/)).not.toBeInTheDocument();
  });

  it("welcomes the user and shows their rank", () => {
    renderDashboard();

    expect(screen.getByText("Ready to focus, test")).toBeInTheDocument();
    expect(screen.getByText("Silver III")).toBeInTheDocument();
  });

  it("starts a 25 minute focus and goes to the session page", async () => {
    startSession.mockResolvedValue(null);
    renderDashboard();
    await userEvent.setup().click(screen.getByRole("button", { name: "Start focus (25 min)" }));

    expect(startSession).toHaveBeenCalledWith("user-1", FOCUS_BLOCK);
    expect(await screen.findByText("Session page")).toBeInTheDocument();
  });

  it("shows the error and stays on the page when the session can't start", async () => {
    startSession.mockResolvedValue("Something went wrong");
    renderDashboard();
    await userEvent.setup().click(screen.getByRole("button", { name: "Start focus (25 min)" }));

    expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
    expect(screen.queryByText("Session page")).not.toBeInTheDocument();
  });

  it("links to the custom session page", () => {
    renderDashboard();

    expect(screen.getByRole("link", { name: "Custom session" })).toHaveAttribute("href", "/session/new");
  });
});