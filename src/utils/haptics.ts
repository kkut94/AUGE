import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { usePreferencesStore } from '@/stores/preferencesStore';

/** Light tap feedback, respecting the user's haptics preference. */
export function tapFeedback(): void {
  if (Platform.OS === 'web') return;
  if (!usePreferencesStore.getState().hapticsEnabled) return;
  Haptics.selectionAsync().catch(() => {
    // Haptics are best-effort; some devices have no vibrator.
  });
}
