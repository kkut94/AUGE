import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import path from 'path';

import { useFocusStore } from '@/features/focus/focusStore';
import { idleTimer } from '@/features/focus/focusTimer';
import { resetDatabaseForTesting } from '@/services/database/client';
import { useDataStore } from '@/stores/dataStore';
import { defaultPreferences, usePreferencesStore } from '@/stores/preferencesStore';

const APP_DIR = path.resolve(__dirname, '../app');
// Testing Library 14 events are async — always await them.
const press = async (el: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    await fireEvent.press(el);
  });
};
const type = async (el: Parameters<typeof fireEvent.changeText>[0], text: string) => {
  await act(async () => {
    await fireEvent.changeText(el, text);
  });
};

beforeEach(async () => {
  await AsyncStorage.clear();
  usePreferencesStore.setState({ ...defaultPreferences, hasCompletedOnboarding: true });
  // Fresh, migrated in-memory SQLite database for every test.
  await resetDatabaseForTesting();
  await useDataStore.getState().init();
  useFocusStore.setState({ timer: idleTimer });
});

describe('onboarding (spec §16)', () => {
  it('first launch goes through setup and lands on a populated Home', async () => {
    usePreferencesStore.setState({ ...defaultPreferences });
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(await screen.findByText('Welcome to AUGE.')).toBeTruthy();
    expect(screen).toHavePathname('/onboarding');

    await press(screen.getByTestId('onboarding-primary')); // → how it works
    expect(screen.getByText('How AUGE works')).toBeTruthy();
    await press(screen.getByTestId('onboarding-primary')); // → goals
    await press(screen.getByRole('checkbox', { name: 'Focus on studying' }));
    expect(usePreferencesStore.getState().goals).toEqual(['study']);
    await press(screen.getByTestId('onboarding-primary')); // → permissions
    expect(screen.getByText('Usage access')).toBeTruthy();
    await press(screen.getByTestId('onboarding-primary')); // → apps
    // Progress is saved so a restart resumes at this step.
    expect(usePreferencesStore.getState().onboardingStep).toBe(4);
    await press(screen.getByTestId('onboarding-app-com.instagram.android'));
    await press(screen.getByTestId('onboarding-primary')); // → budgets
    await press(screen.getByTestId('budget-com.instagram.android-3600'));
    await press(screen.getByTestId('onboarding-primary')); // finish

    expect(usePreferencesStore.getState().hasCompletedOnboarding).toBe(true);
    expect(await screen.findByTestId('app-card-com.instagram.android')).toBeTruthy();
    expect(screen).toHavePathname('/home');
    // Exactly one Home screen in the stack (no duplicate pushed underneath).
    expect(screen.getAllByTestId('app-card-com.instagram.android', { includeHiddenElements: true })).toHaveLength(1);
    const app = useDataStore.getState().apps[0]!;
    expect(app.dailyBudgetSeconds).toBe(3600);
  });
});

describe('home dashboard states (spec §6.3)', () => {
  it('shows an empty state and honest monitoring notice with no apps', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('No apps yet')).toBeTruthy();
    expect(screen.getByText("Monitoring isn't connected yet")).toBeTruthy();
  });

  it('loads sample apps and labels the numbers as sample', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/home' });
    await press(await screen.findByRole('button', { name: 'Explore with sample apps' }));
    expect(screen.getByTestId('app-card-com.instagram.android')).toBeTruthy();
    expect(screen.getAllByText(/Sample data/).length).toBeGreaterThan(0);
  });
});

describe('limit management (spec §7)', () => {
  it('adds an app with a validated limit and opens its details', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/limits' });
    await press(await screen.findByTestId('limits-add'));
    await press(await screen.findByTestId('add-app-com.google.android.youtube'));
    await screen.findByText('New limit');

    // Invalid: warning (15m) is not before a 5m allowance.
    await press(screen.getByTestId('allowance-300'));
    await press(screen.getByTestId('warning-900'));
    await press(screen.getByTestId('limit-save'));
    expect(screen.getByText('The warning must come before the allowance runs out')).toBeTruthy();
    expect(useDataStore.getState().apps).toHaveLength(0);

    // Fix it with a custom allowance of 1h 30m.
    await press(screen.getByTestId('allowance-custom'));
    await type(screen.getByTestId('allowance-hours'), '1');
    await type(screen.getByTestId('allowance-minutes'), '30');
    await press(screen.getByTestId('limit-save'));

    expect(useDataStore.getState().apps[0]!.dailyBudgetSeconds).toBe(5400);
    expect(await screen.findByTestId('details-remaining')).toBeTruthy();
    expect(screen.getByText('YouTube')).toBeTruthy();
  });

  it('prevents duplicate apps — already-monitored apps open their details', async () => {
    await useDataStore.getState().loadDemoApps();
    await renderRouter(APP_DIR, { initialUrl: '/modals/add-app' });
    const row = await screen.findByTestId('add-app-com.instagram.android');
    expect(within(row).getByText('Monitored')).toBeTruthy();
    await press(row);
    expect(await screen.findByTestId('details-remaining')).toBeTruthy();
    expect(useDataStore.getState().apps.filter((a) => a.packageName === 'com.instagram.android')).toHaveLength(1);
  });

  it('pauses, resumes and removes a limit from the details screen', async () => {
    await useDataStore.getState().loadDemoApps();
    const id = useDataStore.getState().apps[0]!.id;
    await renderRouter(APP_DIR, { initialUrl: `/app-details/${id}` });
    await press(await screen.findByTestId('details-pause'));
    expect(useDataStore.getState().apps[0]!.isPaused).toBe(true);
    expect(screen.getAllByText('Paused').length).toBeGreaterThan(0);
    await press(screen.getByTestId('details-pause'));
    expect(useDataStore.getState().apps[0]!.isPaused).toBe(false);

    await press(screen.getByTestId('details-delete'));
    expect(screen.getByText('Tap again to remove')).toBeTruthy();
    await press(screen.getByTestId('details-delete'));
    expect(useDataStore.getState().apps.find((a) => a.id === id)).toBeUndefined();
  });
});

describe('limit reached + emergency access (spec §10–11)', () => {
  it('flexible mode grants straight away and marks the app temporarily allowed', async () => {
    usePreferencesStore.setState({ commitmentMode: 'flexible' });
    await useDataStore.getState().loadDemoApps();
    const id = useDataStore.getState().apps[0]!.id;
    await renderRouter(APP_DIR, { initialUrl: `/limit-reached/${id}` });
    expect(await screen.findByText("Time’s up for now.")).toBeTruthy();
    expect(screen.getByText('Preview')).toBeTruthy(); // honest: not a real block yet
    await press(screen.getByTestId('limit-reached-emergency'));
    await press(await screen.findByTestId('extension-600'));
    await press(screen.getByTestId('emergency-primary'));
    const grants = useDataStore.getState().emergencyGrants;
    expect(grants).toHaveLength(1);
    expect(grants[0]!.extensionSeconds).toBe(600);
    expect(await screen.findAllByText('Temporarily allowed')).toBeTruthy();
    // Original budget untouched.
    expect(useDataStore.getState().apps[0]!.dailyBudgetSeconds).toBe(45 * 60);
  });

  it('balanced mode requires a confirmation step', async () => {
    usePreferencesStore.setState({ commitmentMode: 'balanced' });
    await useDataStore.getState().loadDemoApps();
    const id = useDataStore.getState().apps[0]!.id;
    await renderRouter(APP_DIR, { initialUrl: `/modals/emergency-access?appId=${id}` });
    await press(await screen.findByTestId('emergency-primary'));
    expect(useDataStore.getState().emergencyGrants).toHaveLength(0);
    expect(screen.getByText(/Unlock Instagram/)).toBeTruthy();
    await press(screen.getByTestId('emergency-primary'));
    expect(useDataStore.getState().emergencyGrants).toHaveLength(1);
  });

  it('hides emergency access when the user turned it off', async () => {
    usePreferencesStore.setState({ emergencyAccessEnabled: false });
    await useDataStore.getState().loadDemoApps();
    const id = useDataStore.getState().apps[0]!.id;
    await renderRouter(APP_DIR, { initialUrl: `/limit-reached/${id}` });
    await screen.findByText("Time’s up for now.");
    expect(screen.queryByTestId('limit-reached-emergency')).toBeNull();
  });
});

describe('focus sessions (spec §12)', () => {
  it('starts, pauses, resumes and records an early end', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/focus' });
    await press(await screen.findByTestId('focus-900'));
    await press(screen.getByTestId('focus-start'));
    expect(useFocusStore.getState().timer.status).toBe('running');
    await press(screen.getByTestId('focus-pause'));
    expect(useFocusStore.getState().timer.status).toBe('paused');
    await press(screen.getByTestId('focus-resume'));
    await press(screen.getByTestId('focus-end'));
    expect(useFocusStore.getState().timer.status).toBe('idle');
    const [record] = useDataStore.getState().focusHistory;
    expect(record).toMatchObject({ status: 'ended_early', plannedDurationSeconds: 900 });
    expect(await screen.findByText('Ended early')).toBeTruthy();
  });
});

describe('insights (spec §14)', () => {
  it('switches ranges and shows a chart from the data', async () => {
    await useDataStore.getState().loadDemoApps();
    await renderRouter(APP_DIR, { initialUrl: '/insights' });
    expect(await screen.findByText('Usage by hour')).toBeTruthy();
    await press(screen.getByRole('radio', { name: '7 days' }));
    expect(screen.getByText('Usage by day')).toBeTruthy();
    expect(screen.getByText('Daily average')).toBeTruthy();
    await press(screen.getByRole('button', { name: /Show numbers as a list/ }));
    // The list view adds a "Today" row in addition to the range switcher's "Today".
    expect(screen.getAllByText('Today').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: /Hide numbers/ })).toBeTruthy();
  });
});
