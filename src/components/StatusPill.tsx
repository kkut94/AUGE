import { AlertTriangle, CheckCircle2, Info, PauseCircle, XCircle, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';

import { AugeText } from './AugeText';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'error' | 'paused';

const toneIcons: Record<StatusTone, LucideIcon> = {
  neutral: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  paused: PauseCircle,
};

/**
 * Small status chip. Always pairs colour with an icon AND a text label so
 * status is never communicated by colour alone (spec §21.3).
 */
export function StatusPill({ label, tone = 'neutral' }: { label: string; tone?: StatusTone }) {
  const { colors } = useTheme();
  const palette = {
    neutral: { fg: colors.primaryStrong, bg: colors.primarySoft },
    paused: { fg: colors.textSecondary, bg: colors.backgroundSecondary },
    success: { fg: colors.success, bg: colors.successSoft },
    warning: { fg: colors.warning, bg: colors.warningSoft },
    error: { fg: colors.error, bg: colors.errorSoft },
  }[tone];
  const Icon = toneIcons[tone];
  return (
    <View accessible accessibilityLabel={`Status: ${label}`} style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Icon size={13} color={palette.fg} strokeWidth={2.4} />
      <AugeText variant="label" style={{ color: palette.fg }}>
        {label}
      </AugeText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
});
