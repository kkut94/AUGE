import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';

import { AugeText } from './AugeText';
import { GlassCard } from './GlassCard';

export type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  caption?: string;
  style?: StyleProp<ViewStyle>;
};

/** Compact metric tile used in grids on Home and Insights. */
export function StatCard({ icon: Icon, label, value, caption, style }: StatCardProps) {
  const { colors } = useTheme();
  return (
    <GlassCard size="sm" style={[styles.card, style]} accessibilityLabel={`${label}: ${value}${caption ? `, ${caption}` : ''}`}>
      <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
        <Icon size={18} color={colors.primary} strokeWidth={2.2} />
      </View>
      <AugeText variant="heading" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AugeText>
      <AugeText variant="caption" color="textSecondary" numberOfLines={2}>
        {label}
      </AugeText>
      {caption ? (
        <AugeText variant="caption" color="textMuted" numberOfLines={1}>
          {caption}
        </AugeText>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140 },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.xs + 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
});
