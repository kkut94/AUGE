import type { ColorScheme, ThemePreference } from './types';

/**
 * Decide which palette to render.
 * `system` follows the OS; if the OS reports nothing we default to light.
 */
export function resolveColorScheme(
  preference: ThemePreference,
  systemScheme: string | null | undefined,
): ColorScheme {
  if (preference === 'light' || preference === 'dark') return preference;
  return systemScheme === 'dark' ? 'dark' : 'light';
}
