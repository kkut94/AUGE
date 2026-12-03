import { FlaskConical } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';

import { AugeText } from './AugeText';

/**
 * Required wherever placeholder numbers are shown before real integrations
 * exist (spec Phase 2 / §6.2: never present simulated data as real usage).
 */
export function SampleDataNotice({ message = 'Sample data — real usage appears once monitoring is connected.' }: { message?: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`Notice: ${message}`}
      style={[styles.box, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
      <FlaskConical size={16} color={colors.warning} strokeWidth={2.2} />
      <AugeText variant="caption" style={[styles.text, { color: colors.text }]}>
        {message}
      </AugeText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  text: { flex: 1 },
});
