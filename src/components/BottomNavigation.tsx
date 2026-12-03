import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { radii, shadowStyle, spacing, useTheme } from '@/theme';
import { tapFeedback } from '@/utils/haptics';

import { AugeText } from './AugeText';

/** Height of the floating bar itself. */
export const TAB_BAR_HEIGHT = 68;
/** Space scrollable content must leave at the bottom so nothing hides behind the bar. */
export const TAB_BAR_CLEARANCE = TAB_BAR_HEIGHT + spacing.xl + spacing.lg;

/**
 * Floating, rounded, translucent tab bar (spec §5.1).
 * Real blur is used on iOS and web. On Android, live blur needs every screen
 * wrapped in a blur target, which is costly — so a translucent surface is used
 * instead (spec §4.4 fallback).
 */
export function BottomNavigation({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();
  const { colors } = theme;
  const useBlur = Platform.OS !== 'android';

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { bottom: Math.max(insets.bottom, spacing.md) + spacing.xs }]}>
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          { borderColor: colors.glassBorder, backgroundColor: useBlur ? 'transparent' : colors.glassFill },
          shadowStyle(theme.elevation.floating, colors.shadow),
        ]}>
        {useBlur ? <BlurView tint={theme.blurTint} intensity={60} style={[StyleSheet.absoluteFill, styles.blur]} /> : null}
        {useBlur ? <View style={[StyleSheet.absoluteFill, styles.blur, { backgroundColor: colors.glassFill }]} /> : null}
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          if (!descriptor) return null;
          const { options } = descriptor;
          const focused = index === state.index;
          const label = typeof options.title === 'string' ? options.title : route.name;
          const color = focused ? colors.primaryStrong : colors.textSecondary;

          const onPress = () => {
            tapFeedback();
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.item}>
              <View style={[styles.indicator, focused && { backgroundColor: colors.primarySoft }]}>
                {options.tabBarIcon?.({ focused, color, size: 22 })}
              </View>
              <AugeText variant="label" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color, fontSize: 11 }}>
                {label}
              </AugeText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: spacing.lg, right: spacing.lg, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 520,
    height: TAB_BAR_HEIGHT,
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
  },
  blur: { borderRadius: radii.lg, overflow: 'hidden' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 56 },
  indicator: { width: 48, height: 30, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
});
