import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import Profile from "../../pages/Profile";

const { useProfile, overrideTypes } = vi.hoisted(() => ({ useProfile: vi.fn(), overrideTypes: vi.fn() }));
vi.mock("../../lib/profile", () => ({ useProfile }));

// fake query chain for supabase.from().select().neq().order().overrideTypes()
vi.mock("../../lib/supabase", () => {
  const query = { select: () => query, neq: () => query, order: () => query, overrideTypes };
  return { supabase: { from: () => query } };
});

// makes a finished session row for the history
function makeSession(id: string, status: "completed" | "abandoned", focusMinutes: number, rpChange: number) {
  return { id, status, focus_minutes: focusMinutes, rp_change: rpChange, started_at: "2026-01-01T18:00:00Z" };
}

describe("Profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProfile.mockReturnValue({ username: "test", tier: 7, rp: 40 });
  });

  it("shows nothing while the profile is loading", () => {
    useProfile.mockReturnValue(null);
    overrideTypes.mockResolvedValue({ data: [] });
    render(<Profile />);

    expect(screen.queryByText("Session history")).not.toBeInTheDocument();
  });

  it("shows the user's stats", async () => {
    overrideTypes.mockResolvedValue({
      data: [makeSession("a", "completed", 60, 10), makeSession("b", "completed", 30, 5), makeSession("c", "abandoned", 25, -8)],
    });
    render(<Profile />);

    expect(await screen.findByText("1.5")).toBeInTheDocument();
    expect(screen.getByText("67%")).toBeInTheDocument();
  });

  it("lists each session with its result and RP", async () => {
    overrideTypes.mockResolvedValue({
      data: [makeSession("a", "completed", 60, 10), makeSession("b", "abandoned", 25, -8)],
    });
    render(<Profile />);

    expect(await screen.findByText("Ended early")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("+10")).toBeInTheDocument();
    expect(screen.getByText("-8")).toBeInTheDocument();
  });

  it("shows a message when there are no sessions yet", async () => {
    overrideTypes.mockResolvedValue({ data: [] });
    render(<Profile />);

    expect(await screen.findByText(/No sessions yet/)).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});