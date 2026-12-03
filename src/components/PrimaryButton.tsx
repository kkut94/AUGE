import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radii, shadowStyle, spacing, useTheme } from '@/theme';
import { tapFeedback } from '@/utils/haptics';

import { AugeText } from './AugeText';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** AUGE's single button component. Minimum 48dp touch target (spec §21.3). */
export function PrimaryButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  disabled,
  loading,
  fullWidth,
  accessibilityHint,
  style,
  testID,
}: PrimaryButtonProps) {
  const theme = useTheme();
  const { colors } = theme;
  const inactive = disabled || loading;

  const fg =
    variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.error : colors.primaryStrong;
  const bg: ViewStyle =
    variant === 'secondary'
      ? { backgroundColor: colors.primarySoft }
      : variant === 'danger'
        ? { backgroundColor: colors.errorSoft }
        : { backgroundColor: 'transparent' };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        bg,
        variant === 'primary' && shadowStyle(theme.elevation.card, colors.primary),
        fullWidth && styles.fullWidth,
        pressed && styles.pressed,
        inactive && styles.disabled,
        style,
      ]}>
      {variant === 'primary' && (
        <LinearGradient
          colors={theme.gradients.button}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radii.button }]}
        />
      )}
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <>
            {Icon && <Icon size={18} color={fg} strokeWidth={2.2} />}
            <AugeText variant="bodyStrong" style={{ color: fg }}>
              {label}
            </AugeText>
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    alignSelf: 'flex-start',
  },
  md: { minHeight: 48 },
  lg: { minHeight: 56, paddingHorizontal: spacing.xxl },
  fullWidth: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.45 },
});
