import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';

import { AugeText } from './AugeText';
import { GlassCard } from './GlassCard';
import { PrimaryButton } from './PrimaryButton';

export type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'error';
};

/** Used for empty, error and permission-missing states — always with a recovery action where one exists. */
export function EmptyState({ icon: Icon, title, message, actionLabel, onAction, tone = 'neutral' }: EmptyStateProps) {
  const { colors } = useTheme();
  const fg = tone === 'error' ? colors.error : colors.primary;
  const bg = tone === 'error' ? colors.errorSoft : colors.primarySoft;
  return (
    <GlassCard size="lg" contentStyle={styles.content}>
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <Icon size={26} color={fg} strokeWidth={2} />
      </View>
      <AugeText variant="subheading" align="center">
        {title}
      </AugeText>
      <AugeText variant="body" color="textSecondary" align="center">
        {message}
      </AugeText>
      {actionLabel && onAction ? (
        <PrimaryButton label={actionLabel} onPress={onAction} variant={tone === 'error' ? 'danger' : 'primary'} style={styles.button} />
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl },
  icon: { width: 56, height: 56, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  button: { marginTop: spacing.md, alignSelf: 'center' },
});
