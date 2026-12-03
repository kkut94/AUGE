import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { createAnimatedComponent, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { usePreferencesStore } from '@/stores/preferencesStore';
import { useTheme } from '@/theme';

const AnimatedCircle = createAnimatedComponent(Circle);

export type ProgressRingProps = {
  /** 0..1 */
  progress: number;
  size?: number;
  strokeWidth?: number;
  children?: ReactNode;
  accessibilityLabel?: string;
};

/** Circular progress indicator (focus timer, daily budget). */
export function ProgressRing({ progress, size = 220, strokeWidth = 14, children, accessibilityLabel }: ProgressRingProps) {
  const theme = useTheme();
  const reduceMotion = usePreferencesStore((s) => s.reduceMotion);
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const animated = useSharedValue(reduceMotion ? clamped : 0);

  useEffect(() => {
    animated.value = reduceMotion ? clamped : withTiming(clamped, { duration: 700 });
  }, [clamped, reduceMotion, animated]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animated.value),
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="augeRing" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.gradients.primary[0]} />
            <Stop offset="1" stopColor={theme.gradients.primary[1]} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={theme.colors.track} strokeWidth={strokeWidth} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#augeRing)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
