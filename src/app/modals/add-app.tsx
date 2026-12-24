import { useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, AugeText, EmptyState, GlassCard, SampleDataNotice, Screen, ScreenHeader, StatusPill, TextField } from '@/components';
import { sampleCatalog } from '@/features/sample/sampleCatalog';
import { useSampleStore } from '@/features/sample/sampleStore';
import { spacing, useTheme } from '@/theme';

export default function AddAppModal() {
  const router = useRouter();
  const { colors } = useTheme();
  const monitored = useSampleStore((s) => s.apps);
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sampleCatalog.filter((a) => !q || a.appName.toLowerCase().includes(q) || a.packageName.includes(q));
  }, [query]);

  return (
    <Screen withTabBar={false}>
      <ScreenHeader title="Add an app" subtitle="Choose an app to give a daily budget" variant="close" />
      <SampleDataNotice message="Sample app list — your real installed apps appear once monitoring is connected." />
      <View style={styles.search}>
        <TextField testID="add-app-search" placeholder="Search apps" value={query} onChangeText={setQuery} accessibilityLabel="Search apps" autoCorrect={false} />
      </View>
      {results.length === 0 ? (
        <EmptyState icon={Search} title="No matching apps" message={`Nothing matches “${query}”.`} />
      ) : (
        <GlassCard padded={false}>
          {results.map((app, i) => {
            const existing = monitored.find((m) => m.packageName === app.packageName);
            return (
              <Pressable
                key={app.packageName}
                testID={`add-app-${app.packageName}`}
                accessibilityRole="button"
                accessibilityLabel={existing ? `${app.appName}, already monitored, opens details` : `${app.appName}, add a limit`}
                onPress={() =>
                  existing
                    ? router.replace(`/app-details/${existing.id}`)
                    : router.push({ pathname: '/modals/edit-limit', params: { packageName: app.packageName } })
                }
                style={({ pressed }) => [
                  styles.row,
                  i < results.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
                  pressed && { opacity: 0.7 },
                ]}>
                <AppIcon name={app.appName} size={40} />
                <View style={styles.flex}>
                  <AugeText variant="bodyStrong">{app.appName}</AugeText>
                  <AugeText variant="caption" color="textSecondary" numberOfLines={1}>
                    {app.packageName}
                  </AugeText>
                </View>
                {existing ? <StatusPill label="Monitored" tone="success" /> : <StatusPill label="Supported" />}
              </Pressable>
            );
          })}
        </GlassCard>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', marginVertical: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, minHeight: 64 },
  flex: { flex: 1, gap: 2 },
});
