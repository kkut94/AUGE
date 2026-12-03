import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemePreference } from '@/theme/types';

/**
 * Small, user-facing preferences (spec §17.1: AsyncStorage for lightweight
 * preferences). Structured data such as budgets and usage lives in SQLite
 * (Phase 3) — never here.
 */
export type PreferencesState = {
  themePreference: ThemePreference;
  hapticsEnabled: boolean;
  /** When true, decorative animations are skipped. */
  reduceMotion: boolean;
  setThemePreference: (value: ThemePreference) => void;
  setHapticsEnabled: (value: boolean) => void;
  setReduceMotion: (value: boolean) => void;
};

export const PREFERENCES_STORAGE_KEY = 'auge.preferences';

export const defaultPreferences = {
  themePreference: 'system' as ThemePreference,
  hapticsEnabled: true,
  reduceMotion: false,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setThemePreference: (themePreference) => set({ themePreference }),
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist data, never functions.
      partialize: ({ themePreference, hapticsEnabled, reduceMotion }) => ({
        themePreference,
        hapticsEnabled,
        reduceMotion,
      }),
    },
  ),
);
