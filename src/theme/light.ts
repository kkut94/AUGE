import { lightColors } from './colors';
import type { Theme } from './types';

export const lightTheme: Theme = {
  scheme: 'light',
  colors: lightColors,
  gradients: {
    background: ['#F6F1FF', '#EFE7FF', '#E9E4FF'],
    primary: ['#A57DF0', '#8A8FF2'],
    button: ['#8659E3', '#5D61D6'],
    orbA: 'rgba(168,130,245,0.28)',
    orbB: 'rgba(138,160,242,0.24)',
  },
  elevation: {
    card: { shadowOpacity: 0.08, shadowRadius: 18, shadowOffsetY: 8, androidElevation: 2 },
    floating: { shadowOpacity: 0.16, shadowRadius: 24, shadowOffsetY: 12, androidElevation: 8 },
  },
  blurTint: 'light',
};
