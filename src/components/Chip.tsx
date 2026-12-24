import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';
import { tapFeedback } from '@/utils/haptics';

import { AugeText } from './AugeText';

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** 'radio' for single choice, 'checkbox' for multi choice. */
  role?: 'radio' | 'checkbox';
  testID?: string;
};

/** Selectable pill. Selection shows a check icon, not just colour. */
export function Chip({ label, selected, onPress, role = 'radio', testID }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, checked: !!selected }}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primarySoft : colors.glassFill,
          borderColor: selected ? colors.primary : colors.glassBorder,
        },
        pressed && styles.pressed,
      ]}>
      {selected ? <Check size={14} color={colors.primaryStrong} strokeWidth={2.6} /> : null}
      <AugeText variant="bodyStrong" style={{ color: selected ? colors.primaryStrong : colors.text, fontSize: 14 }}>
        {label}
      </AugeText>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
