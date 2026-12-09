import { describe, it, expect } from "vitest";
import {
  validateSchedule,
  breakCount,
  breakBank,
  describeSchedule,
  getTimerState,
  formatTime,
  sessionStats,
  type Schedule,
  type Break,
  type SessionRecord,
} from "../../lib/session";

const MIN = 60_000; // one minute in milliseconds

describe("validateSchedule", () => {
  it("accepts valid schedule", () => {
    expect(
      validateSchedule({ focusMinutes: 50, breakEvery: 25, breakMinutes: 5 }),
    ).toBeNull();
  });

  it("rejects sessions shorter than 25 or longer than 180 minutes", () => {
    expect(
      validateSchedule({ focusMinutes: 20, breakEvery: 25, breakMinutes: 0 }),
    ).toContain("between 25 and 180");
    expect(
      validateSchedule({ focusMinutes: 181, breakEvery: 25, breakMinutes: 0 }),
    ).toContain("between 25 and 180");
  });

  it("rejects a session length that isn't a whole number", () => {
    expect(
      validateSchedule({ focusMinutes: 30.5, breakEvery: 25, breakMinutes: 0 }),
    ).toContain("between 25 and 180");
  });

  it("rejects a break interval under 1 minute", () => {
    expect(
      validateSchedule({ focusMinutes: 50, breakEvery: 0, breakMinutes: 0 }),
    ).toContain("at least 1 minute");
  });

  it("rejects a negative break length", () => {
    expect(
      validateSchedule({ focusMinutes: 50, breakEvery: 25, breakMinutes: -1 }),
    ).toContain("can't be negative");
  });

  it("rejects more than 5 minutes of break per 25 minutes of focus", () => {
    expect(
      validateSchedule({ focusMinutes: 50, breakEvery: 25, breakMinutes: 6 }),
    ).toContain("at most 5 minutes");
  });
});

describe("breakCount", () => {
  it("counts break points inside the session only", () => {
    expect(
      breakCount({ focusMinutes: 60, breakEvery: 25, breakMinutes: 5 }),
    ).toBe(2);
    expect(
      breakCount({ focusMinutes: 50, breakEvery: 25, breakMinutes: 5 }),
    ).toBe(1);
  });

  it("has no breaks when the session is one interval long", () => {
    expect(
      breakCount({ focusMinutes: 25, breakEvery: 25, breakMinutes: 0 }),
    ).toBe(0);
  });
});

describe("breakBank", () => {
  it("multiplies the break count by the break length", () => {
    expect(
      breakBank({ focusMinutes: 100, breakEvery: 50, breakMinutes: 10 }),
    ).toBe(10);
    expect(
      breakBank({ focusMinutes: 60, breakEvery: 25, breakMinutes: 5 }),
    ).toBe(10);
  });
});

describe("describeSchedule", () => {
  it("says no breaks when there are no break points", () => {
    expect(
      describeSchedule({ focusMinutes: 25, breakEvery: 25, breakMinutes: 0 }),
    ).toBe("25 min, no breaks");
  });

  it("says no breaks when the break length is 0", () => {
    expect(
      describeSchedule({ focusMinutes: 50, breakEvery: 25, breakMinutes: 0 }),
    ).toBe("50 min, no breaks");
  });

  it("describes a schedule with breaks", () => {
    expect(
      describeSchedule({ focusMinutes: 50, breakEvery: 25, breakMinutes: 5 }),
    ).toBe("50 min, 5 min break every 25");
  });
});

describe("formatTime", () => {
  it("formats minutes and seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(25 * MIN)).toBe("25:00");
    expect(formatTime(61_000)).toBe("1:01");
  });

  it("rounds partial seconds up", () => {
    expect(formatTime(59_500)).toBe("1:00");
  });

  it("puts a minus sign on negative times", () => {
    expect(formatTime(-30_000)).toBe("-0:30");
  });
});

describe("sessionStats", () => {
  function makeSession(
    status: SessionRecord["status"],
    focusMinutes: number,
  ): SessionRecord {
    return {
      id: "x",
      status,
      focus_minutes: focusMinutes,
      rp_change: 0,
      started_at: "2026-01-01T00:00:00Z",
    };
  }

  it("has no completion rate before any sessions", () => {
    expect(sessionStats([])).toEqual({
      completed: 0,
      focusHours: 0,
      completionRate: null,
    });
  });

  it("counts only completed sessions toward hours", () => {
    const sessions = [
      makeSession("completed", 60),
      makeSession("completed", 30),
      makeSession("abandoned", 25),
    ];
    expect(sessionStats(sessions)).toEqual({
      completed: 2,
      focusHours: 1.5,
      completionRate: 67,
    });
  });
});

describe("getTimerState", () => {
  const schedule: Schedule = {
    focusMinutes: 50,
    breakEvery: 25,
    breakMinutes: 5,
  };
  const start = "2026-01-01T00:00:00Z";
  const t0 = Date.parse(start);
  const at = (minutes: number) => new Date(t0 + minutes * MIN).toISOString();

  it("starts with the full session and break bank", () => {
    const timer = getTimerState(schedule, start, [], t0);
    expect(timer.focusLeftMs).toBe(50 * MIN);
    expect(timer.breakLeftMs).toBe(5 * MIN);
    expect(timer.nextBreakInMs).toBe(25 * MIN);
    expect(timer.onBreak).toBe(false);
    expect(timer.done).toBe(false);
  });

  it("counts down focus time", () => {
    const timer = getTimerState(schedule, start, [], t0 + 10 * MIN);
    expect(timer.focusLeftMs).toBe(40 * MIN);
    expect(timer.nextBreakInMs).toBe(15 * MIN);
  });

  it("doesn't count a finished break as focus time", () => {
    const breaks: Break[] = [{ started_at: at(10), ended_at: at(13) }];
    const timer = getTimerState(schedule, start, breaks, t0 + 20 * MIN);
    expect(timer.focusLeftMs).toBe(33 * MIN);
    expect(timer.breakLeftMs).toBe(2 * MIN);
  });

  it("pauses focus time during a running break", () => {
    const breaks: Break[] = [{ started_at: at(10), ended_at: null }];
    const timer = getTimerState(schedule, start, breaks, t0 + 12 * MIN);
    expect(timer.onBreak).toBe(true);
    expect(timer.focusLeftMs).toBe(40 * MIN);
  });

  it("goes negative on break time after going over the bank", () => {
    const breaks: Break[] = [{ started_at: at(10), ended_at: at(17) }];
    const timer = getTimerState(schedule, start, breaks, t0 + 20 * MIN);
    expect(timer.breakLeftMs).toBe(-2 * MIN);
  });

  it("is done at the end and never goes below 0", () => {
    expect(getTimerState(schedule, start, [], t0 + 50 * MIN)).toMatchObject({
      focusLeftMs: 0,
      done: true,
    });
    expect(getTimerState(schedule, start, [], t0 + 60 * MIN)).toMatchObject({
      focusLeftMs: 0,
      done: true,
    });
  });

  it("has no next break after the last break point", () => {
    expect(
      getTimerState(schedule, start, [], t0 + 30 * MIN).nextBreakInMs,
    ).toBeNull();
  });

  it("has no next break when the schedule has no breaks", () => {
    const noBreaks: Schedule = {
      focusMinutes: 25,
      breakEvery: 25,
      breakMinutes: 0,
    };
    expect(getTimerState(noBreaks, start, [], t0).nextBreakInMs).toBeNull();
  });
});
