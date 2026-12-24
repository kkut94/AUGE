import { create } from 'zustand';

import { useDataStore } from '@/stores/dataStore';

import { elapsedSeconds, idleTimer, pauseTimer, resumeTimer, startTimer, type FocusTimerState } from './focusTimer';

/**
 * Focus session controller. Finished sessions are saved to SQLite. The live
 * session is still in memory; Phase 4 persists `timer` so a session survives the app being closed
 * (the timer is already timestamp-based, so that is a storage-only change).
 */
type FocusStore = {
  timer: FocusTimerState;
  start: (plannedSeconds: number) => void;
  pause: () => void;
  resume: () => void;
  /** Finish: `completed` when the countdown hit zero, otherwise ended early. */
  finish: (reason: 'completed' | 'ended_early') => Promise<void>;
};

export const useFocusStore = create<FocusStore>()((set, get) => ({
  timer: idleTimer,
  start: (plannedSeconds) => set({ timer: startTimer(plannedSeconds, Date.now()) }),
  pause: () => set({ timer: pauseTimer(get().timer, Date.now()) }),
  resume: () => set({ timer: resumeTimer(get().timer, Date.now()) }),
  finish: async (reason) => {
    const { timer } = get();
    if (timer.status === 'idle') return;
    const now = Date.now();
    // Reset first so a double tap can't record the same session twice.
    set({ timer: idleTimer });
    await useDataStore.getState().recordFocusSession({
      startedAt: timer.startedAt,
      endedAt: now,
      plannedDurationSeconds: timer.plannedSeconds,
      completedDurationSeconds: elapsedSeconds(timer, now),
      status: reason,
    });
  },
}));
