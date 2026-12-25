/** Dates for people, always in the time zone of their profile. */
const cache = new Map<string, Intl.DateTimeFormat>();
function format(moment: string | number, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  const key = timeZone + JSON.stringify(options);
  let formatter = cache.get(key);
  if (!formatter) cache.set(key, (formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone })));
  return formatter.format(new Date(moment));
}
export const showDate = (moment: string | number, timeZone: string) => format(moment, timeZone, { day: "numeric", month: "short", year: "numeric" });
export const showShortDate = (moment: string | number, timeZone: string) => format(moment, timeZone, { day: "numeric", month: "short" });
export const showDateTime = (moment: string | number, timeZone: string) => format(moment, timeZone, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const showTime = (moment: string | number, timeZone: string) => format(moment, timeZone, { hour: "2-digit", minute: "2-digit" });
/** A `YYYY-MM-DD` day, which has no time zone of its own. */
export const showDay = (day: string) => format(`${day}T12:00:00Z`, "UTC", { weekday: "long", day: "numeric", month: "long" });
/** A month as a heading, such as "December 2026". */
export const monthOf = (moment: string | number, timeZone: string) => format(moment, timeZone, { month: "long", year: "numeric" });
