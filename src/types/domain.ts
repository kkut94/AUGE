/**
 * Core AUGE domain types (spec §18.4). All durations are whole seconds;
 * all timestamps are epoch milliseconds.
 */

export type CommitmentMode = 'flexible' | 'balanced' | 'strict';

/** Every state a limit can be in (spec §7.6). Exhausted ≠ restricted. */
export type LimitStatus =
  | 'active'
  | 'approaching'
  | 'exhausted'
  | 'restriction_pending'
  | 'restricted'
  | 'temporarily_allowed'
  | 'paused'
  | 'permission_unavailable'
  | 'enforcement_unavailable';

export type MonitoredApp = {
  id: string;
  packageName: string;
  appName: string;
  iconUri?: string | null;
};

export type AppLimit = {
  appId: string;
  dailyBudgetSeconds: number;
  /** 0 = warnings off. */
  warningThresholdSeconds: number;
  enforcementEnabled: boolean;
  isPaused: boolean;
};

export type EmergencyGrant = {
  id: string;
  appId: string;
  grantedAt: number;
  expiresAt: number;
  extensionSeconds: number;
  reason?: string;
};

export type FocusSessionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'ended_early';

export type FocusSessionRecord = {
  id: string;
  startedAt: number;
  endedAt: number;
  plannedDurationSeconds: number;
  completedDurationSeconds: number;
  status: 'completed' | 'ended_early';
};
