import { create } from 'zustand';

import { sampleCatalog } from '@/features/sample/sampleCatalog';
import { getDatabase } from '@/services/database/client';
import { importLegacySampleStore } from '@/services/database/legacyImport';
import * as activity from '@/services/database/repositories/activityRepository';
import * as appsRepo from '@/services/database/repositories/appsRepository';
import type { AppEntry, LimitInput, LimitPatch, NewAppInput } from '@/services/database/repositories/appsRepository';
import * as usageRepo from '@/services/database/repositories/usageRepository';
import type { DailyUsageRow } from '@/services/database/repositories/usageRepository';
import type { EmergencyGrant, FocusSessionRecord } from '@/types/domain';
import { lastLocalDateKeys, localDateKey, shiftLocalDays, startOfLocalDay } from '@/utils/localDate';

import { usePreferencesStore } from './preferencesStore';

/**
 * In-memory view of the SQLite database for the screens. SQLite is the
 * source of truth: every change is written there first, then re-read.
 */
export type DataState = {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  /** Local date the loaded data belongs to; a change means midnight passed. */
  dayKey: string;
  apps: AppEntry[];
  /** Recorded usage per app per day, last 30 days. */
  usageDaily: DailyUsageRow[];
  hourlyToday: Record<string, number[]>;
  hourlyYesterday: Record<string, number[]>;
  /** Today's grants plus any still running. */
  emergencyGrants: EmergencyGrant[];
  /** Finished focus sessions, last 30 days, newest first. */
  focusHistory: FocusSessionRecord[];

  init: () => Promise<void>;
  refresh: () => Promise<void>;
  addApp: (app: NewAppInput, limit: LimitInput) => Promise<string>;
  updateLimit: (appId: string, patch: LimitPatch) => Promise<void>;
  removeApp: (appId: string) => Promise<void>;
  grantEmergency: (appId: string, extensionSeconds: number, reason?: string) => Promise<void>;
  recordFocusSession: (s: Omit<FocusSessionRecord, 'id'>) => Promise<void>;
  /** Add four labelled sample apps and turn on sample usage, for exploring. */
  loadDemoApps: () => Promise<void>;
  deleteAllData: () => Promise<void>;
};

const demoSelection: [string, number][] = [
  ['com.instagram.android', 45 * 60],
  ['com.zhiliaoapp.musically', 30 * 60],
  ['com.google.android.youtube', 60 * 60],
  ['com.snapchat.android', 20 * 60],
];

const empty = {
  apps: [],
  usageDaily: [],
  hourlyToday: {},
  hourlyYesterday: {},
  emergencyGrants: [],
  focusHistory: [],
};

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const useDataStore = create<DataState>()((set, get) => {
  /** Write to SQLite, then reload what the screens show. */
  const mutate = async <T,>(fn: (db: Awaited<ReturnType<typeof getDatabase>>, now: number) => Promise<T>): Promise<T> => {
    const db = await getDatabase();
    const result = await fn(db, Date.now());
    await get().refresh();
    return result;
  };

  return {
    status: 'loading',
    error: null,
    dayKey: localDateKey(Date.now()),
    ...empty,

    init: async () => {
      set({ status: 'loading', error: null });
      try {
        const db = await getDatabase();
        const legacy = await importLegacySampleStore(db, Date.now());
        // Phase 2 showed sample usage for those apps; keep that view so nothing
        // looks different until the user chooses otherwise in Settings.
        if (legacy.apps > 0) usePreferencesStore.getState().setShowSampleUsage(true);
        await get().refresh();
        set({ status: 'ready' });
      } catch (e) {
        set({ status: 'error', error: message(e) });
      }
    },

    refresh: async () => {
      const db = await getDatabase();
      const now = Date.now();
      const keys = lastLocalDateKeys(now, 30);
      const [apps, usageDaily, hourlyToday, hourlyYesterday, emergencyGrants, focusHistory] = await Promise.all([
        appsRepo.listApps(db),
        usageRepo.dailyUsage(db, keys[0]!, keys[keys.length - 1]!),
        usageRepo.hourlyUsage(db, localDateKey(now)),
        usageRepo.hourlyUsage(db, localDateKey(shiftLocalDays(now, -1))),
        activity.listEmergencyGrants(db, startOfLocalDay(now)),
        activity.listFocusSessions(db, shiftLocalDays(now, -29)),
      ]);
      set({ apps, usageDaily, hourlyToday, hourlyYesterday, emergencyGrants, focusHistory, dayKey: localDateKey(now) });
    },

    addApp: (app, limit) => mutate((db, now) => appsRepo.addAppWithLimit(db, app, limit, now)),
    updateLimit: (appId, patch) => mutate((db, now) => appsRepo.updateLimit(db, appId, patch, now)),
    removeApp: (appId) => mutate((db, now) => appsRepo.removeApp(db, appId, now)),
    grantEmergency: (appId, extensionSeconds, reason) =>
      mutate(async (db, now) => {
        await activity.grantEmergency(db, { appId, extensionSeconds, reason }, now);
      }),
    recordFocusSession: (s) =>
      mutate(async (db, now) => {
        await activity.insertFocusSession(db, s, now);
      }),
    loadDemoApps: () =>
      mutate(async (db, now) => {
        for (const [pkg, budget] of demoSelection) {
          const app = sampleCatalog.find((c) => c.packageName === pkg);
          if (app) await appsRepo.addAppWithLimit(db, app, { dailyBudgetSeconds: budget, warningThresholdSeconds: 10 * 60, enforcementEnabled: true }, now);
        }
        usePreferencesStore.getState().setShowSampleUsage(true);
      }),
    deleteAllData: () => mutate((db) => activity.deleteAllData(db)),
  };
});
