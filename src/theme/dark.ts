import { darkColors } from './colors';
import type { Theme } from './types';

/**
 * Dark mode is re-evaluated, not inverted (spec §4.7): shadows are nearly
 * invisible on dark backgrounds, so depth comes from lighter elevated
 * surfaces and faint borders instead.
 */
export const darkTheme: Theme = {
  scheme: 'dark',
  colors: darkColors,
  gradients: {
    background: ['#141224', '#11101B', '#0E0D17'],
    primary: ['#B394F7', '#8996F4'],
    button: ['#B394F7', '#8996F4'],
    orbA: 'rgba(152,112,232,0.20)',
    orbB: 'rgba(110,128,240,0.14)',
  },
  elevation: {
    card: { shadowOpacity: 0.3, shadowRadius: 16, shadowOffsetY: 8, androidElevation: 0 },
    floating: { shadowOpacity: 0.45, shadowRadius: 24, shadowOffsetY: 12, androidElevation: 6 },
  },
  blurTint: 'dark',
};
