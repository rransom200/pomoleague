// Session logic with no database calls, so it can be unit tested:
// schedules, presets, validation, timer math and profile stats.

export type Schedule = {
  focusMinutes: number;
  breakEvery: number;
  breakMinutes: number;
};

// The default Pomodoro: one 25-minute focus block, then an optional 5-minute break.
export const FOCUS_BLOCK: Schedule = {
  focusMinutes: 25,
  breakEvery: 25,
  breakMinutes: 0,
};
export const BREAK_MINUTES = 5;

// Presets offered on the Custom session page.
export const PRESETS: { name: string; schedule: Schedule }[] = [
  {
    name: "Pomodoro",
    schedule: { focusMinutes: 50, breakEvery: 25, breakMinutes: 5 },
  },
  {
    name: "Deep work",
    schedule: { focusMinutes: 100, breakEvery: 50, breakMinutes: 10 },
  },
  {
    name: "Marathon",
    schedule: { focusMinutes: 150, breakEvery: 50, breakMinutes: 10 },
  },
];

// Mirrors the database checks so users see the problem before the insert fails.
export function validateSchedule({
  focusMinutes,
  breakEvery,
  breakMinutes,
}: Schedule): string | null {
  if (
    !Number.isInteger(focusMinutes) ||
    focusMinutes < 25 ||
    focusMinutes > 180
  )
    return "Session length must be between 25 and 180 minutes.";
  if (!Number.isInteger(breakEvery) || breakEvery < 1)
    return "Break interval must be at least 1 minute.";
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0)
    return "Break length can't be negative.";
  if (breakMinutes * 5 > breakEvery)
    return "Breaks can be at most 5 minutes per 25 minutes of focus.";
  return null;
}

// Break points only count inside the session: 60 min with breaks every 25 has points at 25 and 50.
export function breakCount({ focusMinutes, breakEvery }: Schedule): number {
  return Math.ceil(focusMinutes / breakEvery) - 1;
}

// Total break minutes the user can spend during the session.
export function breakBank(schedule: Schedule): number {
  return breakCount(schedule) * schedule.breakMinutes;
}

export function describeSchedule(schedule: Schedule): string {
  if (breakCount(schedule) === 0 || schedule.breakMinutes === 0)
    return `${schedule.focusMinutes} min, no breaks`;
  return `${schedule.focusMinutes} min, ${schedule.breakMinutes} min break every ${schedule.breakEvery}`;
}

export type Break = { started_at: string; ended_at: string | null };

export type TimerState = {
  focusLeftMs: number;
  breakLeftMs: number;
  nextBreakInMs: number | null;
  onBreak: boolean;
  done: boolean;
};

const MINUTE = 60_000;

// Works the timer out from timestamps instead of counting down, so it stays
// right after a refresh or a sleeping tab. Focus time = time since the start
// minus time spent on breaks. The server repeats this check when a session ends.
export function getTimerState(
  schedule: Schedule,
  startedAt: string,
  breaks: Break[],
  now: number,
): TimerState {
  const breakMs = breaks.reduce(
    (total, b) =>
      total +
      (b.ended_at ? Date.parse(b.ended_at) : now) -
      Date.parse(b.started_at),
    0,
  );
  const focusedMs = now - Date.parse(startedAt) - breakMs;
  const focusMs = schedule.focusMinutes * MINUTE;
  const intervalMs = schedule.breakEvery * MINUTE;
  const nextBreakAt = (Math.floor(focusedMs / intervalMs) + 1) * intervalMs;
  const focusLeftMs = Math.max(0, focusMs - focusedMs);

  return {
    focusLeftMs,
    breakLeftMs: breakBank(schedule) * MINUTE - breakMs,
    nextBreakInMs:
      schedule.breakMinutes > 0 && nextBreakAt < focusMs
        ? nextBreakAt - focusedMs
        : null,
    onBreak: breaks.some((b) => b.ended_at === null),
    done: focusLeftMs === 0,
  };
}

// Formats milliseconds as m:ss. Negative values (over break) get a leading "-".
export function formatTime(ms: number): string {
  const totalSeconds = Math.ceil(Math.abs(ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${ms < 0 ? "-" : ""}${minutes}:${seconds}`;
}

export type SessionRecord = {
  id: string;
  status: "completed" | "abandoned";
  focus_minutes: number;
  rp_change: number;
  started_at: string;
};

// Stats for the Profile page. completionRate is null when there are no sessions yet.
export function sessionStats(sessions: SessionRecord[]) {
  const completed = sessions.filter((s) => s.status === "completed");
  return {
    completed: completed.length,
    focusHours: completed.reduce((total, s) => total + s.focus_minutes, 0) / 60,
    completionRate: sessions.length
      ? Math.round((completed.length / sessions.length) * 100)
      : null,
  };
}
