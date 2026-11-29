import { describe, expect, it } from "vitest";
import { statusText, summarizeHours } from "./hours-format";

const day = { intervals: [{ open: "10:30", close: "20:00" }] };
const closed = { intervals: [] };

describe("summarizeHours", () => {
  it("groups Monday–Saturday and shows a closed Sunday", () => {
    expect(summarizeHours([closed, day, day, day, day, day, day])).toEqual(["Hétfő–Szombat 10:30–20:00", "Vasárnap zárva"]);
  });
  it("says every day when all days match", () => {
    expect(summarizeHours(Array(7).fill(day))).toEqual(["Minden nap 10:30–20:00"]);
  });
  it("splits differing days", () => {
    const late = { intervals: [{ open: "10:30", close: "22:00" }] };
    expect(summarizeHours([closed, day, day, day, day, late, late])).toEqual([
      "Hétfő–Csütörtök 10:30–20:00",
      "Péntek–Szombat 10:30–22:00",
      "Vasárnap zárva",
    ]);
  });
});

describe("statusText", () => {
  const week = [closed, day, day, day, day, day, day];
  it("shows the closing time when open", () => {
    expect(statusText({ open: true }, week, { weekday: 1, minutes: 12 * 60 })).toBe("Nyitva · 20:00-ig");
  });
  it("shows today's opening before opening time", () => {
    expect(statusText({ open: false, reason: "closed" }, week, { weekday: 2, minutes: 8 * 60 })).toBe("Zárva · ma 10:30-kor nyitunk");
  });
  it("skips a closed Sunday", () => {
    expect(statusText({ open: false, reason: "closed" }, week, { weekday: 6, minutes: 21 * 60 })).toBe("Zárva · hétfőn 10:30-tól");
    expect(statusText({ open: false, reason: "closed" }, week, { weekday: 0, minutes: 12 * 60 })).toBe("Zárva · holnap 10:30-tól");
  });
  it("reports a pause", () => {
    expect(statusText({ open: false, reason: "paused" }, week, { weekday: 1, minutes: 12 * 60 })).toBe("Most nem fogadunk rendelést");
  });
});
