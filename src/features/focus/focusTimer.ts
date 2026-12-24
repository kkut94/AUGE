/**
 * Focus session state machine (spec §12). Time is derived from stored
 * timestamps, never from counting setInterval ticks, so the correct state can
 * be rebuilt after the app is closed and reopened (persistence lands in Phase 4).
 */
export type FocusTimerState =
  | { status: 'idle' }
  | {
      status: 'running' | 'paused';
      plannedSeconds: number;
      startedAt: number;
      /** Active milliseconds banked before the current run segment. */
      accumulatedMs: number;
      /** Start of the current running segment (running only). */
      segmentStartedAt: number | null;
      pausedAt: number | null;
    };

export const idleTimer: FocusTimerState = { status: 'idle' };

export function startTimer(plannedSeconds: number, now: number): FocusTimerState {
  if (!Number.isFinite(plannedSeconds) || plannedSeconds <= 0) throw new Error('Focus duration must be positive');
  return { status: 'running', plannedSeconds, startedAt: now, accumulatedMs: 0, segmentStartedAt: now, pausedAt: null };
}

export function pauseTimer(state: FocusTimerState, now: number): FocusTimerState {
  if (state.status !== 'running' || state.segmentStartedAt == null) return state;
  return {
    ...state,
    status: 'paused',
    accumulatedMs: state.accumulatedMs + Math.max(0, now - state.segmentStartedAt),
    segmentStartedAt: null,
    pausedAt: now,
  };
}

export function resumeTimer(state: FocusTimerState, now: number): FocusTimerState {
  if (state.status !== 'paused') return state;
  return { ...state, status: 'running', segmentStartedAt: now, pausedAt: null };
}

/** Active (non-paused) focus seconds so far, capped at the planned duration. */
export function elapsedSeconds(state: FocusTimerState, now: number): number {
  if (state.status === 'idle') return 0;
  const live = state.status === 'running' && state.segmentStartedAt != null ? Math.max(0, now - state.segmentStartedAt) : 0;
  return Math.min(state.plannedSeconds, Math.floor((state.accumulatedMs + live) / 1000));
}

export function remainingFocusSeconds(state: FocusTimerState, now: number): number {
  if (state.status === 'idle') return 0;
  return Math.max(0, state.plannedSeconds - elapsedSeconds(state, now));
}

export function isTimerComplete(state: FocusTimerState, now: number): boolean {
  return state.status !== 'idle' && remainingFocusSeconds(state, now) === 0;
}
