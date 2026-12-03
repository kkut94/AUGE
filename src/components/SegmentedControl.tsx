import { Pressable, StyleSheet, View } from 'react-native';

import { radii, shadowStyle, spacing, useTheme } from '@/theme';
import { tapFeedback } from '@/utils/haptics';

import { AugeText } from './AugeText';

export type Segment<T extends string> = { value: T; label: string };

export type SegmentedControlProps<T extends string> = {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
};

/** iOS-style segmented selector (theme picker, Insights ranges, presets). */
export function SegmentedControl<T extends string>({ segments, value, onChange, accessibilityLabel }: SegmentedControlProps<T>) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={[styles.track, { backgroundColor: colors.track }]}>
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={segment.label}
            onPress={() => {
              if (!selected) {
                tapFeedback();
                onChange(segment.value);
              }
            }}
            style={[
              styles.segment,
              selected && [{ backgroundColor: colors.elevated }, shadowStyle(theme.elevation.card, colors.shadow)],
            ]}>
            <AugeText variant="label" style={{ color: selected ? colors.primaryStrong : colors.textSecondary }} numberOfLines={1}>
              {segment.label}
            </AugeText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radii.sm, padding: spacing.xs, gap: spacing.xs },
  segment: { flex: 1, minHeight: 40, borderRadius: radii.sm - 4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
});
