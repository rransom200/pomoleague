import { describe, it, expect, vi, beforeEach } from "vitest";
import { startSession } from "../../lib/startSession";

// setup to call a fake supabase instead of using real database
const { from, insert } = vi.hoisted(() => {
  const insert = vi.fn();
  const from = vi.fn(() => ({ insert }));
  return { from, insert };
});

vi.mock("../../lib/supabase", () => ({ supabase: { from } }));

const schedule = { focusMinutes: 50, breakEvery: 25, breakMinutes: 5 };

describe("startSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("inserts a session for the user", async () => {
    insert.mockResolvedValue({ error: null });
    await startSession("user-1", schedule);

    expect(from).toHaveBeenCalledWith("sessions");
    expect(insert).toHaveBeenCalledWith({
      user_id: "user-1",
      focus_minutes: 50,
      break_every: 25,
      break_minutes: 5,
    });
  });

  it("returns null when the session starts", async () => {
    insert.mockResolvedValue({ error: null });
    expect(await startSession("user-1", schedule)).toBeNull();
  });

  it("returns null when a session is already running", async () => {
    insert.mockResolvedValue({
      error: { code: "23505", message: "duplicate key" },
    });
    expect(await startSession("user-1", schedule)).toBeNull();
  });

  it("returns the error message for any other error", async () => {
    insert.mockResolvedValue({
      error: { code: "42501", message: "permission denied" },
    });
    expect(await startSession("user-1", schedule)).toBe("permission denied");
  });
});
