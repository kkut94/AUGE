import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { radii, shadowStyle, spacing, useTheme } from '@/theme';
import { tapFeedback } from '@/utils/haptics';

export type GlassCardProps = ViewProps & {
  /** `glass` = translucent (default). `solid` = opaque card colour. `accent` = primary gradient. */
  tone?: 'glass' | 'solid' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * AUGE's core surface. Glass is simulated with a translucent fill, a light
 * border and a top-edge highlight gradient instead of a live blur, which keeps
 * text readable and is cheap on Android (spec §4.4 fallback).
 */
export function GlassCard({
  tone = 'glass',
  size = 'md',
  padded = true,
  onPress,
  style,
  contentStyle,
  children,
  accessibilityLabel,
  ...rest
}: GlassCardProps) {
  const theme = useTheme();
  const { colors } = theme;
  const radius = size === 'sm' ? radii.sm : size === 'lg' ? radii.lg : radii.md;

  const surface: ViewStyle = {
    borderRadius: radius,
    backgroundColor: tone === 'solid' ? colors.card : tone === 'glass' ? colors.glassFill : colors.primary,
    borderColor: tone === 'accent' ? 'transparent' : colors.glassBorder,
    ...shadowStyle(tone === 'accent' ? theme.elevation.floating : theme.elevation.card, colors.shadow),
  };

  const inner = (
    <>
      {tone === 'accent' ? (
        <LinearGradient
          colors={theme.gradients.button}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      ) : (
        <LinearGradient
          pointerEvents="none"
          colors={[colors.glassHighlight, 'transparent']}
          end={{ x: 0, y: 0.6 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      )}
      <View style={[padded && styles.padding, contentStyle]}>{children}</View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={() => {
          tapFeedback();
          onPress();
        }}
        style={({ pressed }) => [styles.base, surface, pressed && styles.pressed, style]}
        {...rest}>
        {inner}
      </Pressable>
    );
  }

  return (
    <View accessibilityLabel={accessibilityLabel} style={[styles.base, surface, style]} {...rest}>
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: StyleSheet.hairlineWidth * 2 },
  padding: { padding: spacing.lg },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
