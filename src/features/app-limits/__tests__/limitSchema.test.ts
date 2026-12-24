import { parseCustomDuration, validateLimitForm } from '../limitSchema';

const valid = { dailyBudgetSeconds: 45 * 60, warningThresholdSeconds: 10 * 60, enforcementEnabled: true };

describe('limit validation (spec §7.4)', () => {
  it('accepts a normal limit', () => expect(validateLimitForm(valid).ok).toBe(true));
  it('rejects zero and negative allowances', () => {
    expect(validateLimitForm({ ...valid, dailyBudgetSeconds: 0 }).ok).toBe(false);
    expect(validateLimitForm({ ...valid, dailyBudgetSeconds: -60 }).ok).toBe(false);
  });
  it('rejects more than 24 hours', () => expect(validateLimitForm({ ...valid, dailyBudgetSeconds: 25 * 3600 }).ok).toBe(false));
  it('rejects a warning that is not before the allowance ends', () => {
    const r = validateLimitForm({ ...valid, dailyBudgetSeconds: 5 * 60, warningThresholdSeconds: 10 * 60 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.warningThresholdSeconds).toMatch(/before/);
  });
  it('allows warnings off', () => expect(validateLimitForm({ ...valid, warningThresholdSeconds: 0 }).ok).toBe(true));
});

describe('parseCustomDuration', () => {
  it.each([
    ['1', '30', 5400],
    ['', '45', 2700],
    ['2', '', 7200],
    ['', '', 0],
    [' 1 ', '05', 3900],
  ])('%p h %p m → %p s', (h, m, out) => expect(parseCustomDuration(h, m)).toBe(out));
  it.each([
    ['-1', '0'],
    ['1.5', '0'],
    ['abc', '0'],
    ['0', '1e2'],
  ])('rejects %p h %p m', (h, m) => expect(parseCustomDuration(h, m)).toBeNull());
});
