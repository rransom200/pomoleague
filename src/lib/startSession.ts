import { supabase } from "./supabase";
import type { Schedule } from "./session";

// Returns an error message, or null once a session is running.
export async function startSession(
  userId: string,
  schedule: Schedule,
): Promise<string | null> {
  const { error } = await supabase.from("sessions").insert({
    user_id: userId,
    focus_minutes: schedule.focusMinutes,
    break_every: schedule.breakEvery,
    break_minutes: schedule.breakMinutes,
  });
  // 23505 means a session is already running, so the caller just opens it.
  if (!error || error.code === "23505") return null;
  return error.message;
}
