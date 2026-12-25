import { addDays, dayIn, weekStart } from '@/lib/shared';
import type { SessionSummary } from '@/services/schemas';

/** The seven days of this week, and whether there was a finished workout on each. */
export function weekOf(today: string, finished: SessionSummary[], timeZone: string): { day: string; trained: boolean }[] {
  const days = new Set(finished.map((session) => dayIn(session.finished_at ?? session.created_at, timeZone)));
  const first = weekStart(today);
  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(first, index);
    return { day, trained: days.has(day) };
  });
}
/** Weeks in a row with at least one workout. This week counts once it has one, and never breaks the row. */
export function weeksInARow(today: string, finished: SessionSummary[], timeZone: string): number {
  const weeks = new Set(finished.map((session) => weekStart(dayIn(session.finished_at ?? session.created_at, timeZone))));
  let week = weekStart(today);
  let count = weeks.has(week) ? 1 : 0;
  for (week = addDays(week, -7); weeks.has(week); week = addDays(week, -7)) count += 1;
  return count;
}
