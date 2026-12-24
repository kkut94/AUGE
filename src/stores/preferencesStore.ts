import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemePreference } from '@/theme/types';
import type { CommitmentMode } from '@/types/domain';

/**
 * Small, user-facing preferences (spec §17.1: AsyncStorage for lightweight
 * preferences). Structured data such as budgets and usage lives in SQLite
 * (Phase 3) — never here.
 */
export type NotificationPreferences = {
  usageWarnings: boolean;
  limitReached: boolean;
  focusReminders: boolean;
  dailySummary: boolean;
  scheduleReminders: boolean;
};

export type Goal = 'social' | 'study' | 'work' | 'sleep' | 'habits';

type PreferenceData = {
  themePreference: ThemePreference;
  hapticsEnabled: boolean;
  /** When true, decorative animations are skipped. */
  reduceMotion: boolean;
  hasCompletedOnboarding: boolean;
  /** Last onboarding step reached, so a restart resumes there (spec §16.3). */
  onboardingStep: number;
  goals: Goal[];
  commitmentMode: CommitmentMode;
  emergencyAccessEnabled: boolean;
  /** Default emergency extension, in minutes. */
  defaultExtensionMinutes: number;
  /** Strict mode waiting period before an extension, in seconds. */
  strictWaitSeconds: number;
  notifications: NotificationPreferences;
  /**
   * Show SAMPLE usage numbers so screens can be explored before monitoring
   * exists. Off by default: AUGE never shows invented usage unless asked,
   * and always labels it.
   */
  showSampleUsage: boolean;
};

export type PreferencesState = PreferenceData & {
  setThemePreference: (value: ThemePreference) => void;
  setHapticsEnabled: (value: boolean) => void;
  setReduceMotion: (value: boolean) => void;
  setOnboardingStep: (step: number) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  setGoals: (goals: Goal[]) => void;
  setCommitmentMode: (mode: CommitmentMode) => void;
  setEmergencyAccessEnabled: (value: boolean) => void;
  setDefaultExtensionMinutes: (value: number) => void;
  setNotification: (key: keyof NotificationPreferences, value: boolean) => void;
  setShowSampleUsage: (value: boolean) => void;
};

export const PREFERENCES_STORAGE_KEY = 'auge.preferences';

export const defaultPreferences: PreferenceData = {
  themePreference: 'system',
  hapticsEnabled: true,
  reduceMotion: false,
  hasCompletedOnboarding: false,
  onboardingStep: 0,
  goals: [],
  commitmentMode: 'balanced',
  emergencyAccessEnabled: true,
  defaultExtensionMinutes: 5,
  strictWaitSeconds: 30,
  notifications: { usageWarnings: true, limitReached: true, focusReminders: true, dailySummary: false, scheduleReminders: true },
  showSampleUsage: false,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setThemePreference: (themePreference) => set({ themePreference }),
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      setOnboardingStep: (onboardingStep) => set({ onboardingStep }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true, onboardingStep: 0 }),
      resetOnboarding: () => set({ hasCompletedOnboarding: false, onboardingStep: 0 }),
      setGoals: (goals) => set({ goals }),
      setCommitmentMode: (commitmentMode) => set({ commitmentMode }),
      setEmergencyAccessEnabled: (emergencyAccessEnabled) => set({ emergencyAccessEnabled }),
      setDefaultExtensionMinutes: (defaultExtensionMinutes) => set({ defaultExtensionMinutes }),
      setNotification: (key, value) => set((s) => ({ notifications: { ...s.notifications, [key]: value } })),
      setShowSampleUsage: (showSampleUsage) => set({ showSampleUsage }),
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Persist data only. New fields added later fall back to defaults via the shallow merge.
      partialize: (s): PreferenceData => ({
        themePreference: s.themePreference,
        hapticsEnabled: s.hapticsEnabled,
        reduceMotion: s.reduceMotion,
        hasCompletedOnboarding: s.hasCompletedOnboarding,
        onboardingStep: s.onboardingStep,
        goals: s.goals,
        commitmentMode: s.commitmentMode,
        emergencyAccessEnabled: s.emergencyAccessEnabled,
        defaultExtensionMinutes: s.defaultExtensionMinutes,
        strictWaitSeconds: s.strictWaitSeconds,
        notifications: s.notifications,
        showSampleUsage: s.showSampleUsage,
      }),
    },
  ),
);
