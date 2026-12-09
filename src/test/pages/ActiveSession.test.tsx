import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import type { Break } from "../../lib/session";
import ActiveSession from "../../pages/ActiveSession";

const { useProfile, maybeSingle, rpc } = vi.hoisted(() => ({
  useProfile: vi.fn(),
  maybeSingle: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("../../lib/profile", () => ({ useProfile }));

// fake query chain for the active session lookup and fake rpc calls
vi.mock("../../lib/supabase", () => {
  const query = { select: () => query, eq: () => query, maybeSingle };
  return { supabase: { from: () => query, rpc } };
});

const MIN = 60_000;

// 50 minute session with 5 minute breaks that started some minutes ago
function makeSession(minutesAgo: number, breaks: Break[] = []) {
  return {
    focus_minutes: 50,
    break_every: 25,
    break_minutes: 5,
    started_at: new Date(Date.now() - minutesAgo * MIN).toISOString(),
    session_breaks: breaks,
  };
}

// session page at /session and summary page to see navigation
function renderSession() {
  render(
    <MemoryRouter initialEntries={["/session"]}>
      <Routes>
        <Route path="/session" element={<ActiveSession />} />
        <Route path="/session/summary" element={<p>Summary page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ActiveSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProfile.mockReturnValue({ username: "test", tier: 7, rp: 40 });
    maybeSingle.mockResolvedValue({ data: makeSession(10) });
    // each database function gets its own fake answer
    rpc.mockImplementation(async (name: string) => {
      if (name === "session_reward") return { data: 23 };
      if (name === "quit_penalty") return { data: 12, error: null };
      if (name === "end_session") return { data: { rp_change: -12, tier_before: 7 }, error: null };
      return { data: null, error: null };
    });
  });

  it("shows a message when no session is running", async () => {
    maybeSingle.mockResolvedValue({ data: null });
    renderSession();

    expect(await screen.findByText("No session running.")).toBeInTheDocument();
  });

  it("shows the time left and the RP for completing", async () => {
    renderSession();

    expect(await screen.findByText("40:00")).toBeInTheDocument();
    expect(await screen.findByText("Silver III · Complete for +23 RP")).toBeInTheDocument();
  });

  it("warns how much RP ending early costs", async () => {
    renderSession();
    await userEvent.setup().click(await screen.findByRole("button", { name: "End early" }));

    expect(await screen.findByText("12 RP")).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith("quit_penalty");
  });

  it("hides the warning when the user keeps going", async () => {
    const user = userEvent.setup();
    renderSession();
    await user.click(await screen.findByRole("button", { name: "End early" }));
    await user.click(await screen.findByRole("button", { name: "Keep going" }));

    expect(screen.queryByText(/Ending now costs/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "End early" })).toBeInTheDocument();
  });

  it("quits the session and goes to the summary", async () => {
    const user = userEvent.setup();
    renderSession();
    await user.click(await screen.findByRole("button", { name: "End early" }));
    await user.click(await screen.findByRole("button", { name: "End session" }));

    expect(rpc).toHaveBeenCalledWith("end_session", { quit: true });
    expect(await screen.findByText("Summary page")).toBeInTheDocument();
  });

  it("finishes the session once the time is up", async () => {
    maybeSingle.mockResolvedValue({ data: makeSession(60) });
    renderSession();
    await userEvent.setup().click(await screen.findByRole("button", { name: "Finish session" }));

    expect(rpc).toHaveBeenCalledWith("end_session", { quit: false });
    expect(await screen.findByText("Summary page")).toBeInTheDocument();
  });

  it("starts a break", async () => {
    renderSession();
    await userEvent.setup().click(await screen.findByRole("button", { name: "Take break" }));

    expect(rpc).toHaveBeenCalledWith("start_break");
  });

  it("shows the break state during a break", async () => {
    const breaks = [{ started_at: new Date(Date.now() - 2 * MIN).toISOString(), ended_at: null }];
    maybeSingle.mockResolvedValue({ data: makeSession(10, breaks) });
    renderSession();

    expect(await screen.findByText("On break")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "End break" })).toBeInTheDocument();
  });
});