import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { AuthContext } from "../../lib/auth";
import { PRESETS } from "../../lib/session";
import SessionSetup from "../../pages/SessionSetup";

const { startSession } = vi.hoisted(() => ({ startSession: vi.fn() }));
vi.mock("../../lib/startSession", () => ({ startSession }));

// setup page at /session/new with a logged in user and session page to see navigation
function renderSetup() {
  const session = { user: { id: "user-1" } } as Session;
  render(
    <AuthContext.Provider value={{ session, loading: false }}>
      <MemoryRouter initialEntries={["/session/new"]}>
        <Routes>
          <Route path="/session/new" element={<SessionSetup />} />
          <Route path="/session" element={<p>Session page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("SessionSetup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts with the Pomodoro preset selected", () => {
    renderSetup();

    expect(screen.getByRole("button", { name: /Pomodoro/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Deep work/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText(/Total break time: 5 min/)).toBeInTheDocument();
  });

  it("fills in the fields when a preset is picked", async () => {
    renderSetup();
    await userEvent.setup().click(screen.getByRole("button", { name: /Deep work/ }));

    expect(screen.getByRole("button", { name: /Deep work/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Session length (min)")).toHaveValue(100);
    expect(screen.getByLabelText("Break length (min)")).toHaveValue(10);
  });

  it("shows an error and disables start for a session that's too short", async () => {
    renderSetup();
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText("Session length (min)"));
    await user.type(screen.getByLabelText("Session length (min)"), "20");

    expect(screen.getByText(/between 25 and 180/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();
  });

  it("starts the chosen session and goes to the session page", async () => {
    startSession.mockResolvedValue(null);
    renderSetup();
    await userEvent.setup().click(screen.getByRole("button", { name: "Start session" }));

    expect(startSession).toHaveBeenCalledWith("user-1", PRESETS[0].schedule);
    expect(await screen.findByText("Session page")).toBeInTheDocument();
  });

  it("shows the error when the session can't start", async () => {
    startSession.mockResolvedValue("Something went wrong");
    renderSetup();
    await userEvent.setup().click(screen.getByRole("button", { name: "Start session" }));

    expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
    expect(screen.queryByText("Session page")).not.toBeInTheDocument();
  });
});