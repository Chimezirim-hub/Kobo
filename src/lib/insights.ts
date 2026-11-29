import { isoDaysAgo } from './format';

// A streak is the number of consecutive days with at least one logged transaction.
// It stays alive if you logged yesterday but haven't logged yet today.
export function computeStreak(dates: string[]): { streak: number; loggedToday: boolean } {
  const set = new Set(dates);
  const loggedToday = set.has(isoDaysAgo(0));
  let offset = loggedToday ? 0 : 1;
  let streak = 0;
  while (offset < 400 && set.has(isoDaysAgo(offset))) {
    streak += 1;
    offset += 1;
  }
  return { streak, loggedToday };
}
