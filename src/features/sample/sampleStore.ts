import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AppLimit, EmergencyGrant, FocusSessionRecord, MonitoredApp } from '@/types/domain';

import type { CatalogApp } from './sampleCatalog';
import { sampleCatalog } from './sampleCatalog';
import { sampleUsageFor } from './sampleUsage';

/**
 * TEMPORARY Phase 2 data store — holds SAMPLE apps and usage so every screen
 * can be exercised on a phone. Phase 3 replaces this with the SQLite
 * repositories; screens read through `src/features/app-limits/useLimits.ts`
 * so the swap stays local.
 */
export type SampleAppEntry = MonitoredApp & AppLimit & { createdAt: number };

export type SampleState = {
  apps: SampleAppEntry[];
  emergencyGrants: EmergencyGrant[];
  focusHistory: FocusSessionRecord[];
  addApp: (app: CatalogApp, limit: Omit<AppLimit, 'appId' | 'isPaused'>) => string;
  updateLimit: (appId: string, patch: Partial<Omit<AppLimit, 'appId'>>) => void;
  removeApp: (appId: string) => void;
  grantEmergency: (appId: string, extensionSeconds: number, reason: string | undefined, now: number) => void;
  recordFocusSession: (record: FocusSessionRecord) => void;
  loadDemoApps: () => void;
  resetAll: () => void;
};

const SAMPLE_KEY = 'auge.sample.v1';

let counter = 0;
const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${(counter++).toString(36)}`;

const demoSelection: [string, number][] = [
  ['com.instagram.android', 45 * 60],
  ['com.zhiliaoapp.musically', 30 * 60],
  ['com.google.android.youtube', 60 * 60],
  ['com.snapchat.android', 20 * 60],
];

export const useSampleStore = create<SampleState>()(
  persist(
    (set, get) => ({
      apps: [],
      emergencyGrants: [],
      focusHistory: [],
      addApp: (app, limit) => {
        const existing = get().apps.find((a) => a.packageName === app.packageName);
        if (existing) return existing.id; // spec §22.2: no duplicate selection
        const id = newId('app');
        set((s) => ({
          apps: [
            ...s.apps,
            { id, packageName: app.packageName, appName: app.appName, iconUri: null, appId: id, isPaused: false, createdAt: Date.now(), ...limit },
          ],
        }));
        return id;
      },
      updateLimit: (appId, patch) =>
        set((s) => ({ apps: s.apps.map((a) => (a.id === appId ? { ...a, ...patch } : a)) })),
      removeApp: (appId) =>
        set((s) => ({ apps: s.apps.filter((a) => a.id !== appId), emergencyGrants: s.emergencyGrants.filter((g) => g.appId !== appId) })),
      grantEmergency: (appId, extensionSeconds, reason, now) =>
        set((s) => ({
          emergencyGrants: [
            ...s.emergencyGrants,
            { id: newId('grant'), appId, grantedAt: now, expiresAt: now + extensionSeconds * 1000, extensionSeconds, reason: reason?.trim() || undefined },
          ],
        })),
      recordFocusSession: (record) => set((s) => ({ focusHistory: [record, ...s.focusHistory].slice(0, 200) })),
      loadDemoApps: () => {
        for (const [pkg, budget] of demoSelection) {
          const app = sampleCatalog.find((c) => c.packageName === pkg);
          if (app) get().addApp(app, { dailyBudgetSeconds: budget, warningThresholdSeconds: 10 * 60, enforcementEnabled: true });
        }
      },
      resetAll: () => set({ apps: [], emergencyGrants: [], focusHistory: [] }),
    }),
    {
      name: SAMPLE_KEY,
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ apps, emergencyGrants, focusHistory }) => ({ apps, emergencyGrants, focusHistory }),
    },
  ),
);

/** Sample "used today" for an app — derived, never stored, never presented as real. */
export function sampleUsedSeconds(app: Pick<SampleAppEntry, 'packageName' | 'dailyBudgetSeconds'>): number {
  return Math.round(sampleUsageFor(app.packageName).todayFraction * app.dailyBudgetSeconds);
}
