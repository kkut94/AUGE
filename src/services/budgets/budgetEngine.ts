import type { LimitStatus } from '@/types/domain';

/** Remaining = allowance − usage, never negative (spec §9.2). */
export function remainingSeconds(dailyBudgetSeconds: number, usedSeconds: number): number {
  const budget = Math.max(0, safe(dailyBudgetSeconds));
  const used = Math.max(0, safe(usedSeconds));
  return Math.max(0, budget - used);
}

export function isExhausted(dailyBudgetSeconds: number, usedSeconds: number): boolean {
  return dailyBudgetSeconds > 0 && safe(usedSeconds) >= dailyBudgetSeconds;
}

export type StatusInput = {
  dailyBudgetSeconds: number;
  usedSeconds: number;
  warningThresholdSeconds: number;
  isPaused: boolean;
  /** Expiry time of the latest emergency grant, if any. */
  emergencyExpiresAt?: number | null;
  now: number;
  /** Is real usage data available? */
  monitoringAvailable: boolean;
  /** Can AUGE actually block the app on this device? (Phase 6) */
  enforcementAvailable: boolean;
  enforcementEnabled: boolean;
};

/**
 * Derive one limit's display status. Precedence, highest first:
 * paused → no permission → temporary grant → exhausted/restricted → approaching → active.
 * "restricted" is only reported when enforcement is genuinely available,
 * so the UI never claims a block that isn't happening (spec §10.5).
 */
export function deriveLimitStatus(input: StatusInput): LimitStatus {
  if (input.isPaused) return 'paused';
  if (!input.monitoringAvailable) return 'permission_unavailable';
  if (input.emergencyExpiresAt && input.emergencyExpiresAt > input.now) return 'temporarily_allowed';

  if (isExhausted(input.dailyBudgetSeconds, input.usedSeconds)) {
    if (!input.enforcementEnabled) return 'exhausted';
    return input.enforcementAvailable ? 'restricted' : 'exhausted';
  }

  const remaining = remainingSeconds(input.dailyBudgetSeconds, input.usedSeconds);
  if (input.warningThresholdSeconds > 0 && remaining <= input.warningThresholdSeconds) return 'approaching';
  return 'active';
}

export type StatusPresentation = { label: string; tone: 'neutral' | 'success' | 'warning' | 'error' | 'paused' };

export const statusPresentation: Record<LimitStatus, StatusPresentation> = {
  active: { label: 'On track', tone: 'success' },
  approaching: { label: 'Approaching limit', tone: 'warning' },
  exhausted: { label: 'Limit reached', tone: 'error' },
  restriction_pending: { label: 'Restriction pending', tone: 'warning' },
  restricted: { label: 'Restricted', tone: 'error' },
  temporarily_allowed: { label: 'Temporarily allowed', tone: 'neutral' },
  paused: { label: 'Paused', tone: 'paused' },
  permission_unavailable: { label: 'No usage access', tone: 'warning' },
  enforcement_unavailable: { label: 'Blocking unavailable', tone: 'warning' },
};

function safe(n: number): number {
  return Number.isFinite(n) ? n : 0;
}
