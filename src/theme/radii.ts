/** Corner radii (spec §4.6). */
export const radii = {
  xs: 8,
  sm: 16, // small card
  md: 22, // standard card
  lg: 28, // large container
  button: 20,
  pill: 999,
} as const;

export type RadiusToken = keyof typeof radii;
