import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { screenPadding, spacing } from '@/theme';

import { AugeText } from './AugeText';
import { GradientBackground } from './GradientBackground';
import { TAB_BAR_CLEARANCE } from './BottomNavigation';

export type ScreenProps = {
  title?: string;
  subtitle?: string;
  /** Element shown to the right of the title. */
  headerRight?: ReactNode;
  children: ReactNode;
  /** Set false for fixed layouts (e.g. focus timer). */
  scroll?: boolean;
  /** Reserve space for the floating tab bar. True for tab screens. */
  withTabBar?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * Standard screen frame: gradient background, edge-to-edge safe-area
 * handling, consistent padding and a large title (spec §21.4).
 */
export function Screen({ title, subtitle, headerRight, children, scroll = true, withTabBar = true, contentStyle }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding: ViewStyle = {
    paddingTop: insets.top + spacing.lg,
    paddingBottom: (withTabBar ? TAB_BAR_CLEARANCE : spacing.xxl) + insets.bottom,
    paddingHorizontal: screenPadding,
  };

  const header = title ? (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <AugeText variant="title" accessibilityRole="header">
          {title}
        </AugeText>
        {subtitle ? (
          <AugeText variant="body" color="textSecondary">
            {subtitle}
          </AugeText>
        ) : null}
      </View>
      {headerRight}
    </View>
  ) : null;

  return (
    <GradientBackground>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[padding, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, padding, contentStyle]}>
          {header}
          {children}
        </View>
      )}
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.xl, gap: spacing.md },
  headerText: { flex: 1, gap: spacing.xs },
});
