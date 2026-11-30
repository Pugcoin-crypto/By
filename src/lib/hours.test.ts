import { describe, expect, it } from "vitest";
import { effectiveWeek, isWithinOpeningHours, storeState, upcomingSpecialDays } from "./hours";
import { seedSettings } from "./menu-seed";

// 2026-11-27 is a Friday; Budapest is UTC+1 in winter.
const at = (utc: string) => new Date(utc);

describe("opening hours 10:30–20:00 Europe/Budapest", () => {
  it("is closed before 10:30 local", () => {
    expect(isWithinOpeningHours(seedSettings, at("2026-11-27T09:29:00Z"))).toBe(false);
  });
  it("is open at 10:30 local", () => {
    expect(isWithinOpeningHours(seedSettings, at("2026-11-27T09:30:00Z"))).toBe(true);
  });
  it("is closed at 20:00 local", () => {
    expect(isWithinOpeningHours(seedSettings, at("2026-11-27T19:00:00Z"))).toBe(false);
    expect(isWithinOpeningHours(seedSettings, at("2026-11-27T18:59:00Z"))).toBe(true);
  });
  it("follows summer time (UTC+2)", () => {
    expect(isWithinOpeningHours(seedSettings, at("2026-07-01T08:30:00Z"))).toBe(true);
    expect(isWithinOpeningHours(seedSettings, at("2026-07-01T18:00:00Z"))).toBe(false);
  });
  it("handles intervals past midnight", () => {
    const late = { ...seedSettings, openingHours: Array(7).fill({ intervals: [{ open: "18:00", close: "02:00" }] }) };
    expect(isWithinOpeningHours(late, at("2026-11-27T23:30:00Z"))).toBe(true);
    expect(isWithinOpeningHours(late, at("2026-11-27T12:00:00Z"))).toBe(false);
  });
});

describe("storeState", () => {
  it("reports a pause with the custom message", () => {
    const s = storeState({ ...seedSettings, acceptingOrders: false, pauseMessage: "Telt ház!" }, at("2026-11-27T12:00:00Z"));
    expect(s).toEqual({ open: false, reason: "paused", message: "Telt ház!" });
  });
  it("tells today's hours when closed", () => {
    const s = storeState(seedSettings, at("2026-11-27T20:00:00Z"));
    expect(s.open).toBe(false);
    if (!s.open) expect(s.message).toContain("10:30–20:00");
  });
});

describe("special days (holidays)", () => {
  const xmas = {
    ...seedSettings,
    specialDays: [
      { date: "2026-12-24", intervals: [{ open: "10:30", close: "14:00" }], note: "Boldog karácsonyt!" },
      { date: "2026-12-25", intervals: [] },
      { date: "2026-11-01", intervals: [] },
      { date: "2027-02-01", intervals: [] },
    ],
  };
  it("closes the store all day on a closed special day", () => {
    // 2026-12-25 is a Friday, normally open.
    expect(isWithinOpeningHours(xmas, at("2026-12-25T12:00:00Z"))).toBe(false);
    const s = storeState(xmas, at("2026-12-25T12:00:00Z"));
    expect(s).toMatchObject({ open: false, reason: "closed", message: "Ma zárva vagyunk." });
  });
  it("uses the shortened hours and shows the note", () => {
    expect(isWithinOpeningHours(xmas, at("2026-12-24T12:00:00Z"))).toBe(true);
    const s = storeState(xmas, at("2026-12-24T13:30:00Z"));
    expect(s.open).toBe(false);
    if (!s.open) expect(s.message).toBe("Most zárva vagyunk. Nyitvatartás ma: 10:30–14:00. Boldog karácsonyt!");
  });
  it("applies within the coming week only", () => {
    // From Monday 2026-12-21: Thursday 24th short, Friday 25th closed.
    const week = effectiveWeek(xmas, at("2026-12-21T12:00:00Z"));
    expect(week[4].intervals).toEqual([{ open: "10:30", close: "14:00" }]);
    expect(week[5].intervals).toEqual([]);
    // A week earlier the regular hours still show.
    expect(effectiveWeek(xmas, at("2026-12-14T12:00:00Z"))[5].intervals).toEqual(seedSettings.openingHours[5].intervals);
  });
  it("lists upcoming days only, soonest first", () => {
    expect(upcomingSpecialDays(xmas, at("2026-12-01T12:00:00Z")).map((d) => d.date)).toEqual(["2026-12-24", "2026-12-25"]);
  });
});
