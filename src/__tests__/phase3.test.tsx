/**
 * Phase 3 — local data & business logic, tested through the real router
 * against a real (in-memory) SQLite database.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import path from 'path';

import { useFocusStore } from '@/features/focus/focusStore';
import { idleTimer } from '@/features/focus/focusTimer';
import { getDatabase, resetDatabaseForTesting } from '@/services/database/client';
import { LEGACY_SAMPLE_KEY } from '@/services/database/legacyImport';
import { recordUsage } from '@/services/database/repositories/usageRepository';
import { useDataStore } from '@/stores/dataStore';
import { defaultPreferences, usePreferencesStore } from '@/stores/preferencesStore';
import { startOfLocalDay } from '@/utils/localDate';

const APP_DIR = path.resolve(__dirname, '../app');
const MIN = 60_000;
const press = async (el: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    await fireEvent.press(el);
  });
};
const addInstagram = () =>
  useDataStore.getState().addApp(
    { packageName: 'com.instagram.android', appName: 'Instagram', category: 'Social' },
    { dailyBudgetSeconds: 30 * 60, warningThresholdSeconds: 5 * 60, enforcementEnabled: true },
  );
/** Simulate closing and reopening the app: memory is wiped, the database file stays. */
const relaunch = async () => {
  await act(async () => {
    useDataStore.setState({ status: 'loading', apps: [], focusHistory: [], emergencyGrants: [], usageDaily: [] });
    await useDataStore.getState().init();
  });
};

beforeEach(async () => {
  await AsyncStorage.clear();
  usePreferencesStore.setState({ ...defaultPreferences, hasCompletedOnboarding: true });
  useFocusStore.setState({ timer: idleTimer });
  await resetDatabaseForTesting();
  await useDataStore.getState().init();
});

describe('persistence (spec §17)', () => {
  it('apps, limit changes, extensions and focus sessions survive a relaunch', async () => {
    const id = await addInstagram();
    await useDataStore.getState().updateLimit(id, { dailyBudgetSeconds: 20 * 60, isPaused: true });
    await useDataStore.getState().grantEmergency(id, 300, 'call');
    await useDataStore.getState().recordFocusSession({ startedAt: Date.now() - 25 * MIN, endedAt: Date.now(), plannedDurationSeconds: 1500, completedDurationSeconds: 1500, status: 'completed' });

    await relaunch();

    const s = useDataStore.getState();
    expect(s.apps).toHaveLength(1);
    expect(s.apps[0]).toMatchObject({ id, dailyBudgetSeconds: 1200, isPaused: true });
    expect(s.emergencyGrants[0]).toMatchObject({ appId: id, extensionSeconds: 300, reason: 'call' });
    expect(s.focusHistory[0]).toMatchObject({ status: 'completed', plannedDurationSeconds: 1500 });
  });
});

describe('honest usage (spec rule: never fake monitoring)', () => {
  it('without monitoring, used time is 0 and the UI says why', async () => {
    const id = await addInstagram();
    await renderRouter(APP_DIR, { initialUrl: `/app-details/${id}` });
    expect(await screen.findByText('No usage recorded yet')).toBeTruthy();
    expect(screen.getByText('No usage access')).toBeTruthy();
    expect(screen.getByTestId('details-remaining')).toHaveTextContent('30m');
    expect(screen.queryByText(/Sample data/)).toBeNull();
  });

  it('Home does not claim apps are "on track" when usage cannot be measured', async () => {
    await addInstagram();
    await renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('needs usage access')).toBeTruthy();
    expect(screen.getByText('not recorded yet')).toBeTruthy();
    expect(screen.queryByText('Today so far')).toBeNull();
  });

  it('Insights shows no fake charts, and sample preview is an explicit choice', async () => {
    await addInstagram();
    await renderRouter(APP_DIR, { initialUrl: '/insights' });
    expect(await screen.findByText('Charts appear once usage is recorded')).toBeTruthy();
    expect(screen.queryByText('Usage by hour')).toBeNull();
    await press(screen.getByRole('button', { name: 'Preview with sample usage' }));
    expect(usePreferencesStore.getState().showSampleUsage).toBe(true);
    expect(await screen.findByText('Usage by hour')).toBeTruthy();
    expect(screen.getAllByText(/Sample data/).length).toBeGreaterThan(0);
  });
});

describe('budget engine on recorded usage (spec §7.3)', () => {
  it('counts only today’s usage — a session crossing midnight is split', async () => {
    const id = await addInstagram();
    const now = Date.now();
    const midnight = startOfLocalDay(now);
    const afterMidnight = Math.min(10 * MIN, now - midnight);
    const db = await getDatabase();
    // 15 minutes before midnight + up to 10 minutes after it.
    await recordUsage(db, { appId: id, startedAt: midnight - 15 * MIN, endedAt: midnight + afterMidnight, source: 'test' }, now);
    await useDataStore.getState().refresh();

    await renderRouter(APP_DIR, { initialUrl: `/app-details/${id}` });
    const remaining = Math.round((30 * MIN - afterMidnight) / MIN);
    expect(await screen.findByTestId('details-remaining')).toHaveTextContent(`${remaining}m`);
    const yesterday = useDataStore.getState().usageDaily.find((r) => r.seconds === 900);
    expect(yesterday).toBeTruthy();
  });
});

describe('upgrade from Phase 2', () => {
  it('imports the old sample store once, keeps sample view on, and removes the old copy', async () => {
    const legacy = {
      state: {
        apps: [
          { id: 'app_old', packageName: 'com.zhiliaoapp.musically', appName: 'TikTok', dailyBudgetSeconds: 1800, warningThresholdSeconds: 600, enforcementEnabled: true, isPaused: false, createdAt: 1 },
        ],
        emergencyGrants: [{ appId: 'app_old', grantedAt: Date.now() - MIN, expiresAt: Date.now() + 4 * MIN, extensionSeconds: 300 }],
        focusHistory: [{ startedAt: Date.now() - 30 * MIN, endedAt: Date.now() - 5 * MIN, plannedDurationSeconds: 1500, completedDurationSeconds: 1500, status: 'completed' }],
      },
      version: 1,
    };
    await AsyncStorage.setItem(LEGACY_SAMPLE_KEY, JSON.stringify(legacy));
    await resetDatabaseForTesting();
    await useDataStore.getState().init();

    const s = useDataStore.getState();
    expect(s.apps.map((a) => a.appName)).toEqual(['TikTok']);
    expect(s.emergencyGrants).toHaveLength(1);
    expect(s.focusHistory).toHaveLength(1);
    expect(usePreferencesStore.getState().showSampleUsage).toBe(true);
    expect(await AsyncStorage.getItem(LEGACY_SAMPLE_KEY)).toBeNull();

    // Running again does not duplicate anything.
    await relaunch();
    expect(useDataStore.getState().apps).toHaveLength(1);
  });
});

describe('delete all data (spec §17.3)', () => {
  it('needs two taps, then removes everything', async () => {
    await useDataStore.getState().loadDemoApps();
    await renderRouter(APP_DIR, { initialUrl: '/settings' });
    const row = await screen.findByTestId('settings-delete-all');
    await press(row);
    expect(useDataStore.getState().apps).toHaveLength(4); // first tap only arms it
    expect(screen.getByText('Tap again to delete everything')).toBeTruthy();
    await press(screen.getByTestId('settings-delete-all'));
    expect(useDataStore.getState().apps).toHaveLength(0);
    expect(usePreferencesStore.getState().showSampleUsage).toBe(false);
    expect(screen.getByText(/all apps, limits, usage and sessions were deleted/)).toBeTruthy();
    await relaunch();
    expect(useDataStore.getState().apps).toHaveLength(0);
  });
});
