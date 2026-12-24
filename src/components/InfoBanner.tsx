import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';

import { AugeText } from './AugeText';

export type InfoBannerProps = {
  icon: LucideIcon;
  title: string;
  message: string;
  tone?: 'neutral' | 'warning' | 'error';
  actionLabel?: string;
  onAction?: () => void;
};

/** Inline status banner — e.g. "Monitoring isn't connected yet". */
export function InfoBanner({ icon: Icon, title, message, tone = 'neutral', actionLabel, onAction }: InfoBannerProps) {
  const { colors } = useTheme();
  const fg = tone === 'error' ? colors.error : tone === 'warning' ? colors.warning : colors.primaryStrong;
  const bg = tone === 'error' ? colors.errorSoft : tone === 'warning' ? colors.warningSoft : colors.primarySoft;
  return (
    <View accessible accessibilityRole="summary" accessibilityLabel={`${title}. ${message}`} style={[styles.box, { backgroundColor: bg }]}>
      <Icon size={20} color={fg} strokeWidth={2.2} />
      <View style={styles.text}>
        <AugeText variant="bodyStrong">{title}</AugeText>
        <AugeText variant="caption" color="textSecondary">
          {message}
        </AugeText>
        {actionLabel && onAction ? (
          <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10} style={styles.action}>
            <AugeText variant="bodyStrong" style={{ color: fg }}>
              {actionLabel}
            </AugeText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg, borderRadius: radii.md, alignItems: 'flex-start' },
  text: { flex: 1, gap: 2 },
  action: { marginTop: spacing.sm, minHeight: 32, justifyContent: 'center' },
});
