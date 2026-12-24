import { deriveLimitStatus, isExhausted, remainingSeconds, type StatusInput } from '../budgetEngine';

const base: StatusInput = {
  dailyBudgetSeconds: 3600,
  usedSeconds: 0,
  warningThresholdSeconds: 600,
  isPaused: false,
  emergencyExpiresAt: null,
  now: 1_000_000,
  monitoringAvailable: true,
  enforcementAvailable: false,
  enforcementEnabled: true,
};

describe('remainingSeconds (spec §9.2, §9.5)', () => {
  it('zero usage leaves the whole budget', () => expect(remainingSeconds(3600, 0)).toBe(3600));
  it('partial usage', () => expect(remainingSeconds(3600, 42 * 60)).toBe(18 * 60));
  it('exact exhaustion is zero', () => expect(remainingSeconds(3600, 3600)).toBe(0));
  it('usage beyond the budget never goes negative', () => expect(remainingSeconds(3600, 5000)).toBe(0));
  it('guards bad input', () => {
    expect(remainingSeconds(Number.NaN, 10)).toBe(0);
    expect(remainingSeconds(3600, -50)).toBe(3600);
  });
});

describe('isExhausted', () => {
  it('true at and beyond the budget', () => {
    expect(isExhausted(60, 60)).toBe(true);
    expect(isExhausted(60, 61)).toBe(true);
    expect(isExhausted(60, 59)).toBe(false);
  });
});

describe('deriveLimitStatus (spec §7.6)', () => {
  it('active when well within budget', () => expect(deriveLimitStatus(base)).toBe('active'));
  it('approaching at the warning threshold', () =>
    expect(deriveLimitStatus({ ...base, usedSeconds: 3000 })).toBe('approaching'));
  it('no approaching state when warnings are off', () =>
    expect(deriveLimitStatus({ ...base, usedSeconds: 3500, warningThresholdSeconds: 0 })).toBe('active'));
  it('exhausted — not restricted — when enforcement is unavailable', () =>
    expect(deriveLimitStatus({ ...base, usedSeconds: 3600 })).toBe('exhausted'));
  it('restricted only when enforcement is available and enabled', () => {
    expect(deriveLimitStatus({ ...base, usedSeconds: 3600, enforcementAvailable: true })).toBe('restricted');
    expect(deriveLimitStatus({ ...base, usedSeconds: 3600, enforcementAvailable: true, enforcementEnabled: false })).toBe('exhausted');
  });
  it('paused wins over everything', () =>
    expect(deriveLimitStatus({ ...base, usedSeconds: 9999, isPaused: true })).toBe('paused'));
  it('reports missing permission instead of guessing', () =>
    expect(deriveLimitStatus({ ...base, monitoringAvailable: false })).toBe('permission_unavailable'));
  it('temporarily allowed during an emergency grant, back to exhausted after expiry', () => {
    const grant = { ...base, usedSeconds: 3600, emergencyExpiresAt: base.now + 60_000 };
    expect(deriveLimitStatus(grant)).toBe('temporarily_allowed');
    expect(deriveLimitStatus({ ...grant, now: base.now + 60_001 })).toBe('exhausted');
  });
});
