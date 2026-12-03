import { Image, StyleSheet, View } from 'react-native';

import { radii, useTheme } from '@/theme';

import { AugeText } from './AugeText';

export type AppIconProps = {
  name: string;
  /** Base64 PNG data URI or file URI supplied by the native module (Phase 5). */
  uri?: string | null;
  size?: number;
};

/**
 * App icon with a graceful monogram fallback. Real icons will come from the
 * Android package manager once native integration lands; until then the
 * fallback guarantees nothing ever renders blank.
 */
export function AppIcon({ name, uri, size = 44 }: AppIconProps) {
  const { colors } = useTheme();
  const radius = Math.round(size * 0.28);
  if (uri) {
    return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius }} accessibilityIgnoresInvertColors />;
  }
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.fallback, { width: size, height: size, borderRadius: Math.min(radius, radii.sm), backgroundColor: colors.primarySoft }]}>
      <AugeText variant="subheading" style={{ color: colors.primaryStrong, fontSize: size * 0.42, lineHeight: size * 0.5 }}>
        {initial}
      </AugeText>
    </View>
  );
}

const styles = StyleSheet.create({ fallback: { alignItems: 'center', justifyContent: 'center' } });
