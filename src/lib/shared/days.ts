/** The calendar day a moment falls on in a time zone, as `YYYY-MM-DD`. */
export function dayIn(moment: Date | string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(typeof moment === "string" ? new Date(moment) : moment);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Add days to a `YYYY-MM-DD` day. Works on the calendar, so clock changes do not matter. */
export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** The Monday of the week that a day belongs to. */
export function weekStart(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/** The first moment of a calendar day in a time zone. */
export function startOfDayIn(day: string, timeZone: string): Date {
  return fromClock(`${day}T00:00`, timeZone);
}

/** A moment as a clock shows it in a time zone, as `YYYY-MM-DDTHH:MM` for a date and time field. */
export function toClock(moment: Date | string, timeZone: string): string {
  const time = new Date(moment);
  return new Date(time.getTime() + offsetAt(time, timeZone)).toISOString().slice(0, 16);
}

/** The moment at which a clock in a time zone shows `YYYY-MM-DDTHH:MM`. */
export function fromClock(clock: string, timeZone: string): Date {
  const guess = new Date(`${clock.slice(0, 16)}:00Z`).getTime();
  // Two passes settle days on which the clocks change.
  let result = guess;
  for (let pass = 0; pass < 2; pass += 1) result = guess - offsetAt(new Date(result), timeZone);
  return new Date(result);
}

function offsetAt(moment: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(moment);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const local = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return local - Math.floor(moment.getTime() / 1000) * 1000;
}

/** Whether this device knows the time zone name. */
export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** A short relative time, such as "10 minutes ago". */
export function timeAgo(moment: Date | string, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - new Date(moment).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const steps: [number, string][] = [
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [Number.POSITIVE_INFINITY, "week"],
  ];
  let value = Math.floor(seconds / 60);
  for (const [size, name] of steps) {
    if (value < size) return `${value} ${name}${value === 1 ? "" : "s"} ago`;
    value = Math.floor(value / size);
  }
  return "";
}
