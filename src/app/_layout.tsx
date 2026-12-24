import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useStoresHydrated } from '@/hooks/useHydrated';
import { ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Keep the tabs underneath any screen opened directly (deep links, notifications). */
export const unstable_settings = { anchor: '(tabs)' };

function ThemedStack() {
  const theme = useTheme();

  useEffect(() => {
    // Root view colour shows behind screens during transitions / keyboard.
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
  }, [theme.colors.background]);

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
  // If fonts fail we still start — system font is the documented fallback (spec §4.5).
  const ready = (fontsLoaded || !!fontError) && hydrated;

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
