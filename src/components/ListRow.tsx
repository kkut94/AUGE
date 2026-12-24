import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';
import { tapFeedback } from '@/utils/haptics';

import { AugeText } from './AugeText';

export type ListRowProps = {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  /** Text or element shown on the right. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Renders a switch when provided. */
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  divider?: boolean;
  destructive?: boolean;
  testID?: string;
};

/** Row for settings-style lists. Put several inside a <GlassCard padded={false}>. */
export function ListRow({ icon: Icon, title, subtitle, trailing, onPress, switchValue, onSwitchChange, divider, destructive, testID }: ListRowProps) {
  const { colors } = useTheme();
  const hasSwitch = switchValue !== undefined && !!onSwitchChange;
  const titleColor = destructive ? colors.error : colors.text;

  const content = (
    <View style={[styles.row, divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }]}>
      {Icon ? (
        <View style={[styles.icon, { backgroundColor: destructive ? colors.errorSoft : colors.primarySoft }]}>
          <Icon size={18} color={destructive ? colors.error : colors.primary} strokeWidth={2.2} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AugeText variant="bodyStrong" style={{ color: titleColor }}>
          {title}
        </AugeText>
        {subtitle ? (
          <AugeText variant="caption" color="textSecondary">
            {subtitle}
          </AugeText>
        ) : null}
      </View>
      {typeof trailing === 'string' ? (
        <AugeText variant="caption" color="textSecondary">
          {trailing}
        </AugeText>
      ) : (
        trailing
      )}
      {hasSwitch ? (
        <Switch
          accessibilityLabel={title}
          value={switchValue}
          onValueChange={(v) => {
            tapFeedback();
            onSwitchChange(v);
          }}
          trackColor={{ true: colors.primary, false: colors.track }}
          thumbColor="#FFFFFF"
          // react-native-web only: keeps the thumb white when on
          {...({ activeThumbColor: '#FFFFFF' } as object)}
        />
      ) : null}
      {onPress && !hasSwitch ? <ChevronRight size={18} color={colors.textMuted} /> : null}
    </View>
  );

  if (onPress && !hasSwitch) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
        onPress={() => {
          tapFeedback();
          onPress();
        }}
        style={({ pressed }) => pressed && { opacity: 0.7 }}>
        {content}
      </Pressable>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, minHeight: 56 },
  icon: { width: 34, height: 34, borderRadius: radii.xs + 2, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});
