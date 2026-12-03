import { darkColors, lightColors, type ColorTokens } from '../colors';
import { darkTheme } from '../dark';
import { lightTheme } from '../light';
import { resolveColorScheme } from '../resolveScheme';

/** WCAG 2.x relative luminance & contrast ratio. */
function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const AA_TEXT = 4.5;
const AA_NON_TEXT = 3;

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
] as const)('%s palette accessibility', (_name, c: ColorTokens) => {
  const surfaces = { background: c.background, backgroundSecondary: c.backgroundSecondary, card: c.card, elevated: c.elevated };

  it.each(Object.entries(surfaces))('text & textSecondary meet AA on %s', (_s, bg) => {
    expect(contrast(c.text, bg)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(c.textSecondary, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(Object.entries(surfaces))('primaryStrong (accent text) meets AA on %s', (_s, bg) => {
    expect(contrast(c.primaryStrong, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(Object.entries(surfaces))('textMuted and primary (graphics) meet 3:1 on %s', (_s, bg) => {
    expect(contrast(c.textMuted, bg)).toBeGreaterThanOrEqual(AA_NON_TEXT);
    expect(contrast(c.primary, bg)).toBeGreaterThanOrEqual(AA_NON_TEXT);
  });

  it('status chip labels meet AA on their soft backgrounds', () => {
    expect(contrast(c.success, c.successSoft)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(c.warning, c.warningSoft)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(c.error, c.errorSoft)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(c.primaryStrong, c.primarySoft)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('progress fills meet 3:1 against the track', () => {
    for (const fill of [c.primary, c.successFill, c.warningFill, c.errorFill]) {
      expect(contrast(fill, c.track)).toBeGreaterThanOrEqual(AA_NON_TEXT);
    }
  });

  it('segmented-control labels meet AA on the track', () => {
    expect(contrast(c.textSecondary, c.track)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe('button gradients', () => {
  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('%s: onPrimary text meets AA on every button gradient stop', (_n, theme) => {
    for (const stop of theme.gradients.button) {
      expect(contrast(theme.colors.onPrimary, stop)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });
});

describe('theme parity', () => {
  it('light and dark palettes define exactly the same tokens', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });
  it('dark mode is re-evaluated, not just a background swap', () => {
    const differing = (Object.keys(lightColors) as (keyof ColorTokens)[]).filter((k) => lightColors[k] !== darkColors[k]);
    expect(differing.length).toBe(Object.keys(lightColors).length);
  });
});

describe('resolveColorScheme', () => {
  it('honours explicit preferences regardless of system', () => {
    expect(resolveColorScheme('light', 'dark')).toBe('light');
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
  });
  it('follows the system in system mode', () => {
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', 'light')).toBe('light');
  });
  it('falls back to light when the system reports nothing', () => {
    expect(resolveColorScheme('system', null)).toBe('light');
    expect(resolveColorScheme('system', undefined)).toBe('light');
    expect(resolveColorScheme('system', 'unspecified')).toBe('light');
  });
});
