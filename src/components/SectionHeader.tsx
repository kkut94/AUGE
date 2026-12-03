import { Pressable, StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AugeText } from './AugeText';

export type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function SectionHeader({ title, subtitle, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AugeText variant="heading" accessibilityRole="header">
          {title}
        </AugeText>
        {subtitle ? (
          <AugeText variant="caption" color="textSecondary">
            {subtitle}
          </AugeText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12} style={styles.action}>
          <AugeText variant="bodyStrong" color="primaryStrong">
            {actionLabel}
          </AugeText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', marginTop: spacing.xxl, marginBottom: spacing.md },
  text: { flex: 1, gap: spacing.xxs },
  action: { minHeight: 44, justifyContent: 'flex-end' },
});
