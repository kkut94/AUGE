import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import path from 'path';

import { PREFERENCES_STORAGE_KEY, defaultPreferences, usePreferencesStore } from '@/stores/preferencesStore';

const APP_DIR = path.resolve(__dirname, '../app');

describe('app shell', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    usePreferencesStore.setState({ ...defaultPreferences, hasCompletedOnboarding: true });
  });

  it('opens on Home and shows all five tabs', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(await screen.findByText('Make today intentional.')).toBeTruthy();
    expect(screen).toHavePathname('/home');
    for (const name of ['home', 'limits', 'focus', 'insights', 'settings']) {
      expect(screen.getByTestId(`tab-${name}`)).toBeTruthy();
    }
  });

  it('switches tabs when a tab is pressed', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await screen.findByText('Make today intentional.');
    await act(async () => {
      await fireEvent.press(screen.getByTestId('tab-focus'));
    });
    expect(await screen.findByText('Protect time for what matters.')).toBeTruthy();
    expect(screen).toHavePathname('/focus');
  });

  it('changes and persists the theme from Settings', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/settings' });
    await screen.findByText('Make AUGE yours.');
    const dark = screen.getByRole('radio', { name: 'Dark' });
    await act(async () => {
      await fireEvent.press(dark);
    });
    expect(usePreferencesStore.getState().themePreference).toBe('dark');
    expect(screen.getByRole('radio', { name: 'Dark' }).props.accessibilityState).toMatchObject({ selected: true });
    const raw = await AsyncStorage.getItem(PREFERENCES_STORAGE_KEY);
    expect(JSON.parse(raw!).state.themePreference).toBe('dark');
  });

  it('opens the design system gallery from Settings (dev builds)', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/settings' });
    await screen.findByText('Make AUGE yours.');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: /Design system/ }));
    });
    expect(await screen.findByText('Every AUGE building block.')).toBeTruthy();
    expect(screen).toHavePathname('/design-system');
  });
});
