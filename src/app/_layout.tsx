import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { DatabaseX } from 'lucide-react-native';
import { useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { EmptyState, GradientBackground } from '@/components';
import { useStoresHydrated } from '@/hooks/useHydrated';
import { useNow } from '@/hooks/useNow';
import { useDataStore } from '@/stores/dataStore';
import { spacing, ThemeProvider, useTheme } from '@/theme';
import { localDateKey } from '@/utils/localDate';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Keep the tabs underneath any screen opened directly (deep links, notifications). */
export const unstable_settings = { anchor: '(tabs)' };

/**
 * Keeps loaded data on the right day: budgets reset at local midnight
 * (spec §7.3) and the app may sit in the background across it.
 */
function useDayRollover() {
  const now = useNow(60_000);
  const dayKey = useDataStore((s) => s.dayKey);
  const refresh = useDataStore((s) => s.refresh);
  useEffect(() => {
    if (localDateKey(now) !== dayKey) refresh().catch(() => {});
  }, [now, dayKey, refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh().catch(() => {});
    });
    return () => sub.remove();
  }, [refresh]);
}

function DatabaseError({ error }: { error: string | null }) {
  const init = useDataStore((s) => s.init);
  return (
    <GradientBackground>
      <View style={styles.error}>
        <EmptyState
          icon={DatabaseX}
          title="AUGE couldn't open its data"
          message={`Your data is stored only on this phone and hasn't been changed. Try again, or restart the app.${error ? `\n\nDetails: ${error}` : ''}`}
          actionLabel="Try again"
          onAction={() => init()}
        />
      </View>
    </GradientBackground>
  );
}

function ThemedStack() {
  const theme = useTheme();
  const dataStatus = useDataStore((s) => s.status);
  const dataError = useDataStore((s) => s.error);
  useDayRollover();

  useEffect(() => {
    // Root view colour shows behind screens during transitions / keyboard.
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
  }, [theme.colors.background]);

  if (dataStatus === 'error') {
    return (
      <>
        <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
        <DatabaseError error={dataError} />
      </>
    );
  }

  return (
    <>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding/index" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="app-details/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="limit-reached/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="modals/add-app" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="modals/edit-limit" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="modals/emergency-access" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="design-system" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const hydrated = useStoresHydrated();
  const dataStatus = useDataStore((s) => s.status);
  const initData = useDataStore((s) => s.init);
  // Open + migrate the database after preferences load (the legacy import may update them).
  useEffect(() => {
    if (hydrated && useDataStore.getState().status !== 'ready') initData();
  }, [hydrated, initData]);
  // If fonts fail we still start — system font is the documented fallback (spec §4.5).
  const ready = (fontsLoaded || !!fontError) && hydrated && dataStatus !== 'loading';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <ThemedStack />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, justifyContent: 'center', padding: spacing.xl },
});
