export type Schedule = {
  focusMinutes: number;
  breakEvery: number;
  breakMinutes: number;
};

export const PRESETS: { label: string; schedule: Schedule }[] = [
  {
    label: "Quick: 25 min, no breaks",
    schedule: { focusMinutes: 25, breakEvery: 25, breakMinutes: 0 },
  },
  {
    label: "Pomodoro: 50 min, 5 min every 25",
    schedule: { focusMinutes: 50, breakEvery: 25, breakMinutes: 5 },
  },
  {
    label: "Deep work: 100 min, 10 min every 50",
    schedule: { focusMinutes: 100, breakEvery: 50, breakMinutes: 10 },
  },
  {
    label: "Marathon: 150 min, 10 min every 50",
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

export function breakBank(schedule: Schedule): number {
  return breakCount(schedule) * schedule.breakMinutes;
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

export function formatTime(ms: number): string {
  const totalSeconds = Math.ceil(Math.abs(ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${ms < 0 ? "-" : ""}${minutes}:${seconds}`;
}
