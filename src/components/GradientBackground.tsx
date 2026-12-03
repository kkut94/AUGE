import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '@/theme';

/**
 * Full-bleed lavender gradient with two soft ambient orbs. The orbs are
 * plain translucent circles (no blur) so they cost almost nothing to render.
 */
export function GradientBackground({ children, style, ...rest }: ViewProps) {
  const { gradients } = useTheme();
  return (
    <View style={[styles.root, style]} {...rest}>
      <LinearGradient colors={gradients.background} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[styles.orb, styles.orbA, { backgroundColor: gradients.orbA }]} />
      <View pointerEvents="none" style={[styles.orb, styles.orbB, { backgroundColor: gradients.orbB }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  orb: { position: 'absolute', borderRadius: 999 },
  orbA: { width: 340, height: 340, top: -120, right: -110 },
  orbB: { width: 300, height: 300, top: 260, left: -160 },
});
