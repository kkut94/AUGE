import { useRouter } from 'expo-router';
import { ArrowLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AugeText } from './AugeText';
import { IconButton } from './IconButton';

/** Header for pushed screens and modals: back/close button + title. */
export function ScreenHeader({ title, subtitle, variant = 'back', right }: { title: string; subtitle?: string; variant?: 'back' | 'close'; right?: ReactNode }) {
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <View style={styles.row}>
      <IconButton testID="header-back" icon={variant === 'close' ? X : ArrowLeft} label={variant === 'close' ? 'Close' : 'Back'} onPress={goBack} />
      <View style={styles.text}>
        <AugeText variant="heading" accessibilityRole="header" numberOfLines={1}>
          {title}
        </AugeText>
        {subtitle ? (
          <AugeText variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </AugeText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  text: { flex: 1 },
});
