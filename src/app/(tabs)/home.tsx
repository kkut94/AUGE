import { Eye } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AugeText, EmptyState, Screen } from '@/components';
import { spacing } from '@/theme';

/** Placeholder — the full dashboard is built in Phase 2. */
export default function HomeScreen() {
  return (
    <Screen>
      <View style={styles.brand}>
        <AugeText variant="label" color="primaryStrong" style={styles.wordmark}>
          AUGE
        </AugeText>
        <AugeText variant="title">Make today intentional.</AugeText>
        <AugeText variant="body" color="textSecondary">
          Keep an eye on your time.
        </AugeText>
      </View>
      <EmptyState
        icon={Eye}
        title="Dashboard coming next"
        message="Your daily budgets and progress will appear here. This screen is built in Phase 2."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { gap: spacing.xs, marginBottom: spacing.xxl },
  wordmark: { letterSpacing: 4 },
});
