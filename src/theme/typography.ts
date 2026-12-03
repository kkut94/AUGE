import type { TextStyle } from 'react-native';

/**
 * Inter is loaded per-weight. On Android custom fonts ignore `fontWeight`,
 * so each weight maps to its own family name.
 */
export const fontFamilies = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export type FontWeightToken = keyof typeof fontFamilies;

type VariantSpec = { size: number; lineHeight: number; weight: FontWeightToken; letterSpacing?: number };

/** Type scale (spec §4.5). Keep this list short and deliberate. */
const variantSpecs = {
  /** Huge dashboard numbers / focus timer. */
  display: { size: 44, lineHeight: 52, weight: 'bold', letterSpacing: -1 },
  /** Screen titles. */
  title: { size: 28, lineHeight: 34, weight: 'bold', letterSpacing: -0.5 },
  /** Section headings. */
  heading: { size: 20, lineHeight: 26, weight: 'semibold', letterSpacing: -0.2 },
  /** Card headings. */
  subheading: { size: 16, lineHeight: 22, weight: 'semibold' },
  body: { size: 15, lineHeight: 22, weight: 'regular' },
  bodyStrong: { size: 15, lineHeight: 22, weight: 'medium' },
  /** Small descriptive metadata. */
  caption: { size: 13, lineHeight: 18, weight: 'regular' },
  /** Tiny uppercase labels, tab labels, chips. */
  label: { size: 12, lineHeight: 16, weight: 'semibold', letterSpacing: 0.2 },
} as const satisfies Record<string, VariantSpec>;

export type TextVariant = keyof typeof variantSpecs;

export const typography: Record<TextVariant, TextStyle> = Object.fromEntries(
  Object.entries(variantSpecs).map(([name, spec]) => [
    name,
    {
      fontFamily: fontFamilies[spec.weight],
      fontSize: spec.size,
      lineHeight: spec.lineHeight,
      letterSpacing: 'letterSpacing' in spec ? spec.letterSpacing : 0,
    } satisfies TextStyle,
  ]),
) as Record<TextVariant, TextStyle>;
