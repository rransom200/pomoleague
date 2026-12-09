import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Groups from "../../pages/Groups";

const { overrideTypes, rpc } = vi.hoisted(() => ({ overrideTypes: vi.fn(), rpc: vi.fn() }));

// fake query chain for supabase.from().select().order().overrideTypes() and fake rpc calls
vi.mock("../../lib/supabase", () => {
  const query = { select: () => query, order: () => query, overrideTypes };
  return { supabase: { from: () => query, rpc } };
});

// groups page at /groups and group page to see navigation
function renderGroups() {
  render(
    <MemoryRouter initialEntries={["/groups"]}>
      <Routes>
        <Route path="/groups" element={<Groups />} />
        <Route path="/groups/:groupId" element={<p>Group page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Groups", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    overrideTypes.mockResolvedValue({ data: [] });
  });

  it("shows a message when the user has no groups", () => {
    renderGroups();

    expect(screen.getByText(/not in any groups yet/)).toBeInTheDocument();
  });

  it("lists the user's groups with member counts", async () => {
    overrideTypes.mockResolvedValue({ data: [{ id: "g1", name: "Study Crew", group_members: [{ count: 3 }] }] });
    renderGroups();

    expect(await screen.findByText("Study Crew")).toBeInTheDocument();
    expect(screen.getByText("3 members")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Study Crew/ })).toHaveAttribute("href", "/groups/g1");
  });

  it("creates a group and opens it", async () => {
    rpc.mockResolvedValue({ data: "g1", error: null });
    renderGroups();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Group name"), "Study Crew");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(rpc).toHaveBeenCalledWith("create_group", { group_name: "Study Crew" });
    expect(await screen.findByText("Group page")).toBeInTheDocument();
  });

  it("joins a group with an invite code and opens it", async () => {
    rpc.mockResolvedValue({ data: "g1", error: null });
    renderGroups();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Invite code"), "ABC12345");
    await user.click(screen.getByRole("button", { name: "Join" }));

    expect(rpc).toHaveBeenCalledWith("join_group", { code: "ABC12345" });
    expect(await screen.findByText("Group page")).toBeInTheDocument();
  });

  it("shows the error when the invite code is wrong", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "No group with that invite code" } });
    renderGroups();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Invite code"), "WRONG");
    await user.click(screen.getByRole("button", { name: "Join" }));

    expect(await screen.findByText("No group with that invite code")).toBeInTheDocument();
    expect(screen.queryByText("Group page")).not.toBeInTheDocument();
  });
});