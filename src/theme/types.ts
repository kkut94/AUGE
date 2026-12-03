import type { ColorTokens } from './colors';

export type ColorScheme = 'light' | 'dark';
/** What the user picked in Settings. */
export type ThemePreference = 'light' | 'dark' | 'system';

export type ElevationSpec = {
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffsetY: number;
  androidElevation: number;
};

export type Theme = {
  scheme: ColorScheme;
  colors: ColorTokens;
  gradients: {
    /** Full-screen background gradient stops (top → bottom). */
    background: readonly [string, string, ...string[]];
    /** Primary accent gradient (buttons, progress fills). */
    primary: readonly [string, string, ...string[]];
    /** Filled-button gradient; deeper than `primary` so `onPrimary` text passes 4.5:1. */
    button: readonly [string, string, ...string[]];
    /** Soft ambient colour orbs behind content. */
    orbA: string;
    orbB: string;
  };
  elevation: { card: ElevationSpec; floating: ElevationSpec };
  blurTint: 'light' | 'dark';
};
