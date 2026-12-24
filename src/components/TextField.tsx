import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fontFamilies, radii, spacing, useTheme } from '@/theme';

import { AugeText } from './AugeText';

export type TextFieldProps = TextInputProps & { label?: string; error?: string | null; suffix?: string };

export function TextField({ label, error, suffix, style, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {label ? (
        <AugeText variant="label" color="textSecondary">
          {label}
        </AugeText>
      ) : null}
      <View style={[styles.box, { backgroundColor: colors.card, borderColor: error ? colors.error : colors.divider }]}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          {...rest}
          style={[styles.input, { color: colors.text }, style]}
        />
        {suffix ? (
          <AugeText variant="caption" color="textSecondary">
            {suffix}
          </AugeText>
        ) : null}
      </View>
      {error ? (
        <AugeText variant="caption" color="error" accessibilityLiveRegion="polite">
          {error}
        </AugeText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, flex: 1 },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radii.sm, paddingHorizontal: spacing.md, minHeight: 48, gap: spacing.sm },
  input: { flex: 1, fontFamily: fontFamilies.medium, fontSize: 16, paddingVertical: spacing.sm },
});
