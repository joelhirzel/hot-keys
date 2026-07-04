import { describe, expect, it } from "vitest";
import { calculateAccuracy, calculateBurn, calculateWpm, makeRoomCode } from "./core";

describe("game calculations", () => {
  it("gives racers a four second grace period", () => {
    expect(calculateBurn(4)).toBe(0);
    expect(calculateBurn(5, 3.5)).toBeCloseTo(3.53);
  });

  it("calculates standard five-character WPM and accuracy", () => {
    expect(calculateWpm(250, 60)).toBe(50);
    expect(calculateAccuracy(90, 10)).toBe(90);
    expect(calculateAccuracy(0, 0)).toBe(100);
  });

  it("creates readable six-character room codes", () => {
    expect(makeRoomCode(() => 0)).toBe("AAAAAA");
    expect(makeRoomCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});
