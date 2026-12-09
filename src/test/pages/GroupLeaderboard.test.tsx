import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { AuthContext } from "../../lib/auth";
import GroupLeaderboard from "../../pages/GroupLeaderboard";

const { maybeSingle, overrideTypes } = vi.hoisted(() => ({ maybeSingle: vi.fn(), overrideTypes: vi.fn() }));

// fake query chain for the group lookup and the members lookup
vi.mock("../../lib/supabase", () => {
  const query = { select: () => query, eq: () => query, maybeSingle, overrideTypes };
  return { supabase: { from: () => query } };
});

// leaderboard page at /groups/g1 with a logged in user
function renderLeaderboard() {
  const session = { user: { id: "user-1" } } as Session;
  render(
    <AuthContext.Provider value={{ session, loading: false }}>
      <MemoryRouter initialEntries={["/groups/g1"]}>
        <Routes>
          <Route path="/groups/:groupId" element={<GroupLeaderboard />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("GroupLeaderboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    maybeSingle.mockResolvedValue({ data: { name: "Study Crew", invite_code: "ABCD1234" } });
    overrideTypes.mockResolvedValue({
      data: [
        { profiles: { id: "user-2", username: "sam", tier: 5, rp: 10 } },
        { profiles: { id: "user-1", username: "test", tier: 7, rp: 40 } },
      ],
    });
  });

  it("shows a message when the group doesn't exist", async () => {
    maybeSingle.mockResolvedValue({ data: null });
    overrideTypes.mockResolvedValue({ data: [] });
    renderLeaderboard();

    expect(await screen.findByText("Group not found.")).toBeInTheDocument();
  });

  it("shows the group name and invite code", async () => {
    renderLeaderboard();

    expect(await screen.findByText("Study Crew")).toBeInTheDocument();
    expect(screen.getByText("ABCD1234")).toBeInTheDocument();
  });

  it("ranks players by tier and marks the user's row", async () => {
    renderLeaderboard();
    await screen.findByText("Study Crew");
    const rows = screen.getAllByRole("row");

    expect(within(rows[1]).getByText("test (you)")).toBeInTheDocument();
    expect(rows[1]).toHaveClass("me");
    expect(within(rows[2]).getByText("sam")).toBeInTheDocument();
    expect(rows[2]).not.toHaveClass("me");
  });

  it("copies the invite code", async () => {
    const user = userEvent.setup();
    renderLeaderboard();
    await user.click(await screen.findByRole("button", { name: "Copy" }));

    expect(await navigator.clipboard.readText()).toBe("ABCD1234");
    expect(await screen.findByText("Copied!")).toBeInTheDocument();
  });
});