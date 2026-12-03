import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/stores/preferencesStore';

import { darkTheme } from './dark';
import { lightTheme } from './light';
import { resolveColorScheme } from './resolveScheme';
import type { Theme } from './types';

const ThemeContext = createContext<Theme>(lightTheme);

/**
 * Resolves the user's preference (light / dark / system) into a concrete
 * theme and shares it with every component. Also feeds matching colours to
 * the navigation library so screen transitions never flash white.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = usePreferencesStore((s) => s.themePreference);
  const systemScheme = useColorScheme();
  const scheme = resolveColorScheme(preference, systemScheme);
  const theme = scheme === 'dark' ? darkTheme : lightTheme;

  const navigationTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.card,
        text: theme.colors.text,
        border: theme.colors.divider,
      },
    };
  }, [scheme, theme]);

  return (
    <ThemeContext.Provider value={theme}>
      <NavigationThemeProvider value={navigationTheme}>{children}</NavigationThemeProvider>
    </ThemeContext.Provider>
  );
}

/** Access the active AUGE theme (colours, gradients, elevation). */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}
