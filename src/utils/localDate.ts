/**
 * Local-calendar helpers. Daily budgets reset at the phone's local midnight
 * (spec §7.3), so every "day" in AUGE is a local date key: `YYYY-MM-DD`.
 */
const DAY_MS = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');

/** Local date key for a timestamp, e.g. `2026-12-24`. */
export function localDateKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local midnight at the start of the day containing `t`. */
export function startOfLocalDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Local midnight at the start of the NEXT day. Uses calendar arithmetic, not
 * `+24h`, so days that are 23 or 25 hours long (DST changes) stay correct.
 */
export function startOfNextLocalDay(t: number): number {
  const d = new Date(startOfLocalDay(t));
  d.setDate(d.getDate() + 1);
  return d.getTime();
}

/** Local midnight `n` days before (negative) or after the day containing `t`. */
export function shiftLocalDays(t: number, n: number): number {
  const d = new Date(startOfLocalDay(t));
  d.setDate(d.getDate() + n);
  return d.getTime();
}

/** Date keys for the `count` days ending on the day containing `t`, oldest first. */
export function lastLocalDateKeys(t: number, count: number): string[] {
  return Array.from({ length: count }, (_, i) => localDateKey(shiftLocalDays(t, i - (count - 1))));
}

export { DAY_MS };
