/**
 * Human-friendly duration formatting used across AUGE.
 * All durations in AUGE are stored as whole seconds.
 */

/** "2h 15m", "45m", "30s", "0m". Negative values are clamped to 0. */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  if (s > 0) return `${s}s`;
  return '0m';
}

/** Long form for screen readers: "2 hours 15 minutes". */
export function formatDurationLong(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  if (minutes > 0) parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
  if (parts.length === 0) {
    const secs = s % 60;
    return secs > 0 ? `${secs} ${secs === 1 ? 'second' : 'seconds'}` : '0 minutes';
  }
  return parts.join(' ');
}

/** Timer display: "25:00" or "1:05:09". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const mm = String(minutes).padStart(hours > 0 ? 2 : 1, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm.padStart(2, '0')}:${ss}`;
}

/** Fraction 0..1 of `used` over `total`, safe for zero / bad input. */
export function progressFraction(used: number, total: number): number {
  if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(1, Math.max(0, used / total));
}
