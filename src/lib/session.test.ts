import { describe, it, expect } from "vitest";
import {
  PRESETS,
  validateSchedule,
  breakCount,
  breakBank,
  getTimerState,
  formatTime,
} from "./session";

describe("validateSchedule", () => {
  it("accepts every preset", () => {
    for (const { schedule } of PRESETS)
      expect(validateSchedule(schedule)).toBeNull();
  });

  it("rejects sessions outside 25 to 180 minutes", () => {
    expect(
      validateSchedule({ focusMinutes: 20, breakEvery: 25, breakMinutes: 5 }),
    ).not.toBeNull();
    expect(
      validateSchedule({ focusMinutes: 181, breakEvery: 25, breakMinutes: 5 }),
    ).not.toBeNull();
  });

  it("rejects more than 5 minutes of break per 25 of focus", () => {
    expect(
      validateSchedule({ focusMinutes: 50, breakEvery: 25, breakMinutes: 6 }),
    ).not.toBeNull();
    expect(
      validateSchedule({ focusMinutes: 60, breakEvery: 30, breakMinutes: 6 }),
    ).toBeNull();
  });
});

describe("breakCount and breakBank", () => {
  it("counts only break points inside the session", () => {
    expect(
      breakCount({ focusMinutes: 25, breakEvery: 25, breakMinutes: 5 }),
    ).toBe(0);
    expect(
      breakCount({ focusMinutes: 60, breakEvery: 25, breakMinutes: 5 }),
    ).toBe(2);
  });

  it("banks the total break time", () => {
    expect(
      breakBank({ focusMinutes: 60, breakEvery: 25, breakMinutes: 5 }),
    ).toBe(10);
  });
});

describe("getTimerState", () => {
  const schedule = { focusMinutes: 60, breakEvery: 25, breakMinutes: 5 };
  const start = "2026-01-01T00:00:00Z";
  const at = (minutes: number) => Date.parse(start) + minutes * 60_000;
  const iso = (minutes: number) => new Date(at(minutes)).toISOString();

  it("counts down focus time and the next break", () => {
    const timer = getTimerState(schedule, start, [], at(10));
    expect(timer.focusLeftMs).toBe(50 * 60_000);
    expect(timer.nextBreakInMs).toBe(15 * 60_000);
    expect(timer.onBreak).toBe(false);
  });

  it("pauses focus time during a break", () => {
    const timer = getTimerState(
      schedule,
      start,
      [{ started_at: iso(20), ended_at: null }],
      at(23),
    );
    expect(timer.onBreak).toBe(true);
    expect(timer.focusLeftMs).toBe(40 * 60_000);
    expect(timer.breakLeftMs).toBe(7 * 60_000);
  });

  it("keeps later breaks on schedule after an early break", () => {
    const timer = getTimerState(
      schedule,
      start,
      [{ started_at: iso(20), ended_at: iso(25) }],
      at(40),
    );
    expect(timer.nextBreakInMs).toBe(15 * 60_000);
  });

  it("finishes once all focus time is used", () => {
    const timer = getTimerState(
      schedule,
      start,
      [{ started_at: iso(20), ended_at: iso(25) }],
      at(70),
    );
    expect(timer.done).toBe(true);
    expect(timer.nextBreakInMs).toBeNull();
  });
});

describe("formatTime", () => {
  it("formats minutes and seconds", () => {
    expect(formatTime(90_000)).toBe("1:30");
    expect(formatTime(-5_000)).toBe("-0:05");
  });
});
