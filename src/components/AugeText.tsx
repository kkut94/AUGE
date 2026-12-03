import { Text, type TextProps } from 'react-native';

import { typography, useTheme, type ColorTokens, type TextVariant } from '@/theme';

export type AugeTextProps = TextProps & {
  variant?: TextVariant;
  /** Any colour token name. Defaults to `text`. */
  color?: keyof ColorTokens;
  align?: 'left' | 'center' | 'right';
};

/**
 * The only text component screens should use. Guarantees the type scale,
 * theme-aware colour and sensible font-scaling limits (spec §21.3).
 */
export function AugeText({ variant = 'body', color = 'text', align, style, ...rest }: AugeTextProps) {
  const { colors } = useTheme();
  const isLarge = variant === 'display' || variant === 'title';
  return (
    <Text
      maxFontSizeMultiplier={isLarge ? 1.3 : 1.8}
      {...rest}
      style={[typography[variant], { color: colors[color] }, align && { textAlign: align }, style]}
    />
  );
}
