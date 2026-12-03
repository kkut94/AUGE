import { formatClock, formatDuration, formatDurationLong, progressFraction } from '../duration';

describe('formatDuration', () => {
  it.each([
    [0, '0m'],
    [45, '45s'],
    [60, '1m'],
    [45 * 60, '45m'],
    [3600, '1h'],
    [3600 + 15 * 60, '1h 15m'],
    [3.5 * 3600, '3h 30m'],
    [-30, '0m'],
    [Number.NaN, '0m'],
    [59.9, '59s'],
  ])('%p seconds → %p', (input, expected) => {
    expect(formatDuration(input)).toBe(expected);
  });
});

describe('formatDurationLong', () => {
  it('produces screen-reader friendly text', () => {
    expect(formatDurationLong(3600 + 60)).toBe('1 hour 1 minute');
    expect(formatDurationLong(2 * 3600 + 15 * 60)).toBe('2 hours 15 minutes');
    expect(formatDurationLong(30)).toBe('30 seconds');
    expect(formatDurationLong(0)).toBe('0 minutes');
  });
});

describe('formatClock', () => {
  it.each([
    [25 * 60, '25:00'],
    [65, '01:05'],
    [0, '00:00'],
    [3600 + 5 * 60 + 9, '1:05:09'],
    [-5, '00:00'],
  ])('%p → %p', (input, expected) => {
    expect(formatClock(input)).toBe(expected);
  });
});

describe('progressFraction', () => {
  it('is clamped to 0..1 and safe on bad totals', () => {
    expect(progressFraction(30, 60)).toBe(0.5);
    expect(progressFraction(90, 60)).toBe(1);
    expect(progressFraction(-5, 60)).toBe(0);
    expect(progressFraction(10, 0)).toBe(0);
    expect(progressFraction(Number.NaN, 60)).toBe(0);
  });
});
