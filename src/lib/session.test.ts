import { describe, it, expect } from "vitest";
import { PRESETS, validateSchedule, breakCount, breakBank } from "./session";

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
