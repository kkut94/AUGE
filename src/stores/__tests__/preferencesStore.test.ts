import AsyncStorage from '@react-native-async-storage/async-storage';

import { PREFERENCES_STORAGE_KEY, defaultPreferences, usePreferencesStore } from '../preferencesStore';

describe('preferences persistence', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    usePreferencesStore.setState(defaultPreferences);
  });

  it('defaults to following the system theme', () => {
    expect(usePreferencesStore.getState().themePreference).toBe('system');
  });

  it('writes the theme preference to storage', async () => {
    usePreferencesStore.getState().setThemePreference('dark');
    // zustand persist writes synchronously to the async storage adapter
    await new Promise((r) => setTimeout(r, 0));
    const raw = await AsyncStorage.getItem(PREFERENCES_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.state.themePreference).toBe('dark');
    // functions must never be persisted
    expect(parsed.state.setThemePreference).toBeUndefined();
  });

  it('restores saved preferences after an app restart (rehydrate)', async () => {
    // Fresh process memory holds defaults; disk holds what the user saved last session.
    usePreferencesStore.setState(defaultPreferences);
    await AsyncStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ state: { themePreference: 'light', hapticsEnabled: false, reduceMotion: true }, version: 1 }),
    );
    await usePreferencesStore.persist.rehydrate();
    const s = usePreferencesStore.getState();
    expect(s.themePreference).toBe('light');
    expect(s.hapticsEnabled).toBe(false);
    expect(s.reduceMotion).toBe(true);
  });
});
