import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { AuthContext } from "../../lib/auth";
import { FOCUS_BLOCK } from "../../lib/session";
import SessionSummary from "../../pages/SessionSummary";

const { useProfile, startSession } = vi.hoisted(() => ({ useProfile: vi.fn(), startSession: vi.fn() }));
vi.mock("../../lib/profile", () => ({ useProfile }));
vi.mock("../../lib/startSession", () => ({ startSession }));

type Result = { rp_change: number; tier_before: number; quit: boolean };

// summary page at /session/summary with the session result and home and session pages to see navigation
function renderSummary(result: Result | null) {
  const session = { user: { id: "user-1" } } as Session;
  render(
    <AuthContext.Provider value={{ session, loading: false }}>
      <MemoryRouter initialEntries={[{ pathname: "/session/summary", state: result }]}>
        <Routes>
          <Route path="/session/summary" element={<SessionSummary />} />
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/session" element={<p>Session page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("SessionSummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProfile.mockReturnValue({ username: "test", tier: 7, rp: 63 });
  });

  it("goes home when opened without a session result", () => {
    renderSummary(null);

    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  it("shows the RP earned for a completed session", () => {
    renderSummary({ rp_change: 23, tier_before: 7, quit: false });

    expect(screen.getByText("Session complete")).toBeInTheDocument();
    expect(screen.getByText("+23 RP")).toBeInTheDocument();
  });

  it("celebrates a promotion", () => {
    renderSummary({ rp_change: 23, tier_before: 6, quit: false });

    expect(screen.getByText(/Promoted to Silver III/)).toBeInTheDocument();
  });

  it("shows the RP lost and no break for a quit session", () => {
    renderSummary({ rp_change: -12, tier_before: 7, quit: true });

    expect(screen.getByText("Session ended")).toBeInTheDocument();
    expect(screen.getByText("-12 RP")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /break/ })).not.toBeInTheDocument();
  });

  it("starts a 5 minute break timer", async () => {
    renderSummary({ rp_change: 23, tier_before: 7, quit: false });
    await userEvent.setup().click(screen.getByRole("button", { name: "Start 5-minute break" }));

    expect(screen.getByText("5:00")).toBeInTheDocument();
  });

  it("starts the next focus and goes to the session page", async () => {
    startSession.mockResolvedValue(null);
    renderSummary({ rp_change: 23, tier_before: 7, quit: false });
    await userEvent.setup().click(screen.getByRole("button", { name: "Start next focus" }));

    expect(startSession).toHaveBeenCalledWith("user-1", FOCUS_BLOCK);
    expect(await screen.findByText("Session page")).toBeInTheDocument();
  });
});