import {
  addDays, aiFoodSchema, aiMealSchema, chartWeights, cleanAiFood, dayIn, formatLoad, fromClock, loadValue, toClock, describeEstimate, describeSet, formatWeight, fromCm,
  fromKg, mealTotals, nutrientsMatch, pairColours, setFill, setStatus,
  startOfDayIn, timeAgo, toCm, toKg, totalVolumeKg, usernameSchema, weekStart, withKcal,
} from '@/lib/shared';

describe("units", () => {
  it("shows a pound value again exactly after storing kilograms", () => {
    for (let lb = 0; lb <= 700; lb += 0.5) expect(fromKg(toKg(lb, "lb"), "lb")).toBeCloseTo(lb, 9);
  });
  it("does not change the stored value when the unit changes", () => {
    const stored = toKg(180, "lb");
    formatWeight(stored, "kg");
    formatWeight(stored, "lb");
    expect(stored).toBe(180 * 0.45359237);
    expect(formatWeight(stored, "lb")).toBe("180 lb");
    expect(formatWeight(stored, "kg")).toBe("81.6 kg");
  });
  it("converts inches both ways", () => expect(fromCm(toCm(31.5, "in"), "in")).toBeCloseTo(31.5, 9));
});

describe("sets", () => {
  const set = (completed_reps: number | null, target_reps: number, skipped = false) => ({
    target_reps, completed_reps, target_seconds: null, completed_seconds: null, status: setStatus(completed_reps, target_reps, skipped),
  });
  it("describes full, partial, extra and skipped sets", () => {
    expect(describeSet(set(10, 10))).toBe("10");
    expect(describeSet(set(7, 10))).toBe("7 of 10");
    expect(describeSet(set(12, 10))).toBe("12 of 10");
    expect(describeSet(set(null, 10, true))).toBe("Skipped");
    expect(describeSet(set(0, 10))).toBe("0 of 10");
  });
  it("describes timed sets", () => {
    const timed = { target_reps: null, completed_reps: null, target_seconds: 60, completed_seconds: 45, status: "partial" as const };
    expect(describeSet(timed)).toBe("45 sec of 1:00");
    expect(describeSet({ ...timed, target_seconds: 50 })).toBe("45 of 50 sec");
  });
  it("fills the bar no further than the middle", () => {
    expect(setFill(set(7, 10))).toBeCloseTo(0.7);
    expect(setFill(set(12, 10))).toBe(1);
    expect(setFill(set(null, 10, true))).toBe(0);
    expect(setFill(undefined)).toBe(0);
  });
  it("adds up volume and ignores sets without weight", () =>
    expect(totalVolumeKg([{ completed_reps: 7, actual_weight_kg: 60 }, { completed_reps: 10, actual_weight_kg: null }])).toBe(420));
});

describe("food", () => {
  const eba = { name: "Eba", portion: "2 wraps", kcal: 660, kcal_low: 520, kcal_high: 800, protein_g: 4, carbs_g: 158, fat_g: 1 };
  it("adds up totals in code", () => {
    const beef = { ...eba, name: "Beef", kcal: 140, kcal_low: 110, kcal_high: 170, protein_g: 20, carbs_g: 0, fat_g: 6 };
    expect(mealTotals([eba, beef])).toEqual({ kcal: 800, kcal_low: 630, kcal_high: 970, protein_g: 24, carbs_g: 158, fat_g: 7 });
    expect(mealTotals([]).kcal).toBe(0);
  });
  it("shows a range, never an exact number", () => {
    expect(describeEstimate({ kcal: 652, kcal_low: 518, kcal_high: 803 })).toBe("About 650 kcal, likely 520 to 800");
    const exact = cleanAiFood({ ...eba, kcal_low: 660, kcal_high: 660 });
    expect(exact.kcal_low).toBeLessThan(660);
    expect(exact.kcal_high).toBeGreaterThan(660);
  });
  it("refuses negative and impossible values", () => {
    expect(aiFoodSchema.safeParse({ ...eba, kcal: -1 }).success).toBe(false);
    expect(aiFoodSchema.safeParse({ ...eba, protein_g: 90000 }).success).toBe(false);
    expect(aiMealSchema.safeParse({ foods: "lots" }).success).toBe(false);
  });
  it("flags calories that do not match the nutrients", () => {
    expect(nutrientsMatch(eba)).toBe(true);
    expect(nutrientsMatch({ kcal: 900, protein_g: 5, carbs_g: 10, fat_g: 2 })).toBe(false);
  });
  it("moves the range when the user edits calories", () => {
    expect(withKcal(eba, 330)).toMatchObject({ kcal: 330, kcal_low: 260, kcal_high: 400 });
    expect(withKcal({ ...eba, kcal: 0, kcal_low: 0, kcal_high: 0 }, 100)).toMatchObject({ kcal_low: 100, kcal_high: 100 });
  });
});

describe("the weight chart", () => {
  it("shows the latest weight of each day, oldest day first", () => {
    const day = (time: string) => time.slice(0, 10);
    const saved = (measured_at: string, created_at = measured_at) => ({ measured_at, created_at });
    const morning = saved("2026-12-01T07:00:00Z");
    const evening = saved("2026-12-01T19:00:00Z");
    const next = saved("2026-12-02T07:00:00Z");
    expect(chartWeights([next, evening, morning], day)).toEqual([evening, next]);
  });
  it("takes the one saved last when two have the same time", () => {
    const day = (time: string) => time.slice(0, 10);
    const first = { measured_at: "2026-12-01T07:00:00Z", created_at: "2026-12-01T07:00:10Z" };
    const second = { ...first, created_at: "2026-12-01T07:00:40Z" };
    expect(chartWeights([second, first], day)).toEqual([second]);
  });
});

describe("days", () => {
  it("uses the user's time zone to pick the day", () => {
    expect(dayIn("2026-12-01T23:30:00Z", "Africa/Lagos")).toBe("2026-12-02");
    expect(dayIn("2026-12-01T03:00:00Z", "America/New_York")).toBe("2026-11-30");
  });
  it("finds the start of a day, also when clocks change", () => {
    expect(startOfDayIn("2026-12-02", "Africa/Lagos").toISOString()).toBe("2026-12-01T23:00:00.000Z");
    expect(startOfDayIn("2026-03-29", "Europe/London").toISOString()).toBe("2026-03-29T00:00:00.000Z");
    expect(startOfDayIn("2026-03-30", "Europe/London").toISOString()).toBe("2026-03-29T23:00:00.000Z");
  });
  it("starts weeks on Monday", () => {
    expect(weekStart("2026-12-27")).toBe("2026-12-21");
    expect(weekStart("2026-12-21")).toBe("2026-12-21");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("says how long ago", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    expect(timeAgo("2026-12-01T11:50:00Z", now)).toBe("10 minutes ago");
    expect(timeAgo("2026-12-01T11:00:00Z", now)).toBe("1 hour ago");
    expect(timeAgo("2026-11-20T11:00:00Z", now)).toBe("1 week ago");
  });
});

describe("people", () => {
  it("gives two people different colours on both screens", () => {
    const a = { id: "a", plate_colour: "red" as const };
    const b = { id: "b", plate_colour: "red" as const };
    expect(pairColours([a, b])).toEqual({ a: "red", b: "blue" });
    expect(pairColours([b, a])).toEqual(pairColours([a, b]));
  });
  it("tidies usernames", () => {
    expect(usernameSchema.parse(" Ada_1 ")).toBe("ada_1");
    expect(usernameSchema.safeParse("a b").success).toBe(false);
  });
});

describe("clock times", () => {
  it("goes from a moment to a date field and back in any time zone", () => {
    for (const zone of ["Africa/Lagos", "Europe/London", "America/New_York", "Asia/Kolkata"])
      for (const moment of ["2026-03-29T00:30:00.000Z", "2026-07-01T12:45:00.000Z", "2026-12-24T23:10:00.000Z"])
        expect(fromClock(toClock(moment, zone), zone).toISOString()).toBe(moment);
    expect(toClock("2026-12-24T23:10:00Z", "Africa/Lagos")).toBe("2026-12-25T00:10");
  });
});

describe("small foods", () => {
  it("keeps the estimate inside its range after rounding", () => {
    for (const kcal of [0.2, 0.4, 1, 3.7]) {
      const food = cleanAiFood({ name: "Leaf", portion: "", kcal, kcal_low: kcal, kcal_high: kcal, protein_g: 0, carbs_g: 0, fat_g: 0 });
      expect(food.kcal_low).toBeLessThanOrEqual(kcal);
      expect(food.kcal_high).toBeGreaterThanOrEqual(kcal);
    }
  });
});

describe("lifted weights", () => {
  it("keeps the smallest plates visible", () => {
    expect(formatLoad(51.25, "kg")).toBe("51.25 kg");
    expect(formatLoad(60, "kg")).toBe("60 kg");
    expect(formatLoad(toKg(135, "lb"), "lb")).toBe("135 lb");
    expect(loadValue(51.25, "kg")).toBe(51.25);
    expect(loadValue(toKg(132.5, "lb"), "lb")).toBe(132.5);
  });
  it("separates thousands in an estimate", () => {
    expect(describeEstimate({ kcal: 1160, kcal_low: 930, kcal_high: 1450 })).toBe("About 1,160 kcal, likely 930 to 1,450");
  });
});
