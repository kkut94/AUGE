import { useRouter } from 'expo-router';
import { Plus, ShieldAlert, SlidersHorizontal } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { EmptyState, IconButton, InfoBanner, PrimaryButton, Screen, SectionHeader } from '@/components';
import { AppLimitCard } from '@/features/app-limits/AppLimitCard';
import { ENFORCEMENT_AVAILABLE, useLimitViews } from '@/features/app-limits/useLimits';
import { UsageSourceNotice } from '@/features/app-limits/UsageSourceNotice';
import { useDataStore } from '@/stores/dataStore';
import { spacing } from '@/theme';

export default function LimitsScreen() {
  const router = useRouter();
  const views = useLimitViews();
  const loadDemoApps = useDataStore((s) => s.loadDemoApps);
  const active = views.filter((v) => !v.isPaused);
  const paused = views.filter((v) => v.isPaused);

  return (
    <Screen
      title="Limits"
      subtitle="Daily budgets for distracting apps."
      headerRight={<IconButton testID="limits-add" icon={Plus} label="Add app" onPress={() => router.push('/modals/add-app')} />}>
      {!ENFORCEMENT_AVAILABLE ? (
        <InfoBanner
          icon={ShieldAlert}
          title="Blocking isn't available yet"
          message="AUGE tracks your budgets but can't stop an app from opening in this version. We'll only say an app is blocked when it really is."
        />
      ) : null}

      {views.length === 0 ? (
        <View style={styles.gapTop}>
          <EmptyState
            icon={SlidersHorizontal}
            title="No limits yet"
            message="Add an app and give it a daily allowance."
            actionLabel="Add an app"
            onAction={() => router.push('/modals/add-app')}
          />
          <PrimaryButton label="Explore with sample apps" variant="ghost" onPress={loadDemoApps} style={styles.center} />
        </View>
      ) : (
        <>
          <SectionHeader title="Active" subtitle={`${active.length} ${active.length === 1 ? 'app' : 'apps'}`} />
          <View style={styles.stack}>
            <UsageSourceNotice />
            {active.map((v) => (
              <AppLimitCard key={v.id} view={v} />
            ))}
          </View>
          {paused.length ? (
            <>
              <SectionHeader title="Paused" subtitle="Not counting against a budget" />
              <View style={styles.stack}>
                {paused.map((v) => (
                  <AppLimitCard key={v.id} view={v} />
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  gapTop: { marginTop: spacing.md },
  center: { alignSelf: 'center', marginTop: spacing.sm },
});
