/** 4-pt spacing scale (spec §4.6). */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

/** Horizontal padding for full screens. */
export const screenPadding = spacing.xl;
/** Gap between stacked cards. */
export const cardGap = spacing.md;

export type SpacingToken = keyof typeof spacing;
