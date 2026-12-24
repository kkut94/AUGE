import { create } from 'zustand';

import { useSampleStore } from '@/features/sample/sampleStore';

import { elapsedSeconds, idleTimer, pauseTimer, resumeTimer, startTimer, type FocusTimerState } from './focusTimer';

/**
 * Focus session controller. Phase 2 keeps the live session in memory;
 * Phase 4 persists `timer` so a session survives the app being closed
 * (the timer is already timestamp-based, so that is a storage-only change).
 */
type FocusStore = {
  timer: FocusTimerState;
  start: (plannedSeconds: number) => void;
  pause: () => void;
  resume: () => void;
  /** Finish: `completed` when the countdown hit zero, otherwise ended early. */
  finish: (reason: 'completed' | 'ended_early') => void;
};

export const useFocusStore = create<FocusStore>()((set, get) => ({
  timer: idleTimer,
  start: (plannedSeconds) => set({ timer: startTimer(plannedSeconds, Date.now()) }),
  pause: () => set({ timer: pauseTimer(get().timer, Date.now()) }),
  resume: () => set({ timer: resumeTimer(get().timer, Date.now()) }),
  finish: (reason) => {
    const { timer } = get();
    if (timer.status === 'idle') return;
    const now = Date.now();
    useSampleStore.getState().recordFocusSession({
      id: `focus_${now.toString(36)}`,
      startedAt: timer.startedAt,
      endedAt: now,
      plannedDurationSeconds: timer.plannedSeconds,
      completedDurationSeconds: elapsedSeconds(timer, now),
      status: reason,
    });
    set({ timer: idleTimer });
  },
}));
