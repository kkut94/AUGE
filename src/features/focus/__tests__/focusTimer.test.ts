import { elapsedSeconds, idleTimer, isTimerComplete, pauseTimer, remainingFocusSeconds, resumeTimer, startTimer } from '../focusTimer';

const T0 = 1_700_000_000_000;
const s = (n: number) => n * 1000;

describe('focus timer (spec §12.4–12.5)', () => {
  it('counts down from the planned duration', () => {
    const t = startTimer(25 * 60, T0);
    expect(remainingFocusSeconds(t, T0)).toBe(1500);
    expect(remainingFocusSeconds(t, T0 + s(60))).toBe(1440);
  });

  it('a paused session does not accumulate focus time', () => {
    let t = startTimer(600, T0);
    t = pauseTimer(t, T0 + s(100));
    expect(elapsedSeconds(t, T0 + s(100))).toBe(100);
    expect(elapsedSeconds(t, T0 + s(5000))).toBe(100); // long pause
    t = resumeTimer(t, T0 + s(5000));
    expect(elapsedSeconds(t, T0 + s(5050))).toBe(150);
  });

  it('is reconstructed purely from timestamps (survives a restart)', () => {
    const t = startTimer(300, T0);
    const restored = JSON.parse(JSON.stringify(t)); // e.g. read back from storage
    expect(remainingFocusSeconds(restored, T0 + s(120))).toBe(180);
  });

  it('completes and never goes past the planned time', () => {
    const t = startTimer(60, T0);
    expect(isTimerComplete(t, T0 + s(59))).toBe(false);
    expect(isTimerComplete(t, T0 + s(60))).toBe(true);
    expect(elapsedSeconds(t, T0 + s(999))).toBe(60);
  });

  it('ignores invalid transitions', () => {
    expect(pauseTimer(idleTimer, T0)).toBe(idleTimer);
    const running = startTimer(60, T0);
    expect(resumeTimer(running, T0)).toBe(running);
  });

  it('rejects non-positive durations', () => {
    expect(() => startTimer(0, T0)).toThrow();
    expect(() => startTimer(-5, T0)).toThrow();
  });
});
