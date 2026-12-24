import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShieldAlert, Smartphone } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AugeText,
  ConfirmButton,
  DurationPicker,
  EmptyState,
  GlassCard,
  ListRow,
  PrimaryButton,
  Screen,
  ScreenHeader,
  SectionHeader,
} from '@/components';
import { budgetPresets, validateLimitForm, warningPresets, type LimitForm } from '@/features/app-limits/limitSchema';
import { ENFORCEMENT_AVAILABLE } from '@/features/app-limits/useLimits';
import { sampleCatalog } from '@/features/sample/sampleCatalog';
import { useSampleStore } from '@/features/sample/sampleStore';
import { spacing } from '@/theme';

/** Create a limit (`?packageName=`) or edit one (`?appId=`). */
export default function EditLimitModal() {
  const { appId, packageName } = useLocalSearchParams<{ appId?: string; packageName?: string }>();
  const router = useRouter();
  const existing = useSampleStore((s) => s.apps.find((a) => a.id === appId));
  const addApp = useSampleStore((s) => s.addApp);
  const updateLimit = useSampleStore((s) => s.updateLimit);
  const removeApp = useSampleStore((s) => s.removeApp);
  const catalogApp = sampleCatalog.find((c) => c.packageName === (existing?.packageName ?? packageName));

  const [form, setForm] = useState<LimitForm>({
    dailyBudgetSeconds: existing?.dailyBudgetSeconds ?? 45 * 60,
    warningThresholdSeconds: existing?.warningThresholdSeconds ?? 10 * 60,
    enforcementEnabled: existing?.enforcementEnabled ?? true,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof LimitForm, string>>>({});

  if (!catalogApp) {
    return (
      <Screen withTabBar={false}>
        <ScreenHeader title="Limit" variant="close" />
        <EmptyState icon={Smartphone} title="App unavailable" message="This app can't be found." />
      </Screen>
    );
  }

  const save = () => {
    const result = validateLimitForm(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    if (existing) {
      updateLimit(existing.id, result.value);
      router.back();
    } else {
      const id = addApp(catalogApp, result.value);
      // Close add-app + this modal, land on Limits, then show the new app.
      router.dismissTo('/limits');
      router.push(`/app-details/${id}`);
    }
  };

  return (
    <Screen withTabBar={false}>
      <ScreenHeader title={existing ? 'Edit limit' : 'New limit'} variant="close" />
      <GlassCard contentStyle={styles.appRow}>
        <AppIcon name={catalogApp.appName} size={44} />
        <View>
          <AugeText variant="subheading">{catalogApp.appName}</AugeText>
          <AugeText variant="caption" color="textSecondary">
            {catalogApp.category}
          </AugeText>
        </View>
      </GlassCard>

      <SectionHeader title="Daily allowance" subtitle="Resets every night at midnight" />
      <GlassCard>
        <DurationPicker testIDPrefix="allowance" presets={budgetPresets} valueSeconds={form.dailyBudgetSeconds} onChange={(v) => setForm((f) => ({ ...f, dailyBudgetSeconds: v }))} />
        {errors.dailyBudgetSeconds ? (
          <AugeText variant="caption" color="error" style={styles.error} accessibilityLiveRegion="polite">
            {errors.dailyBudgetSeconds}
          </AugeText>
        ) : null}
      </GlassCard>

      <SectionHeader title="Warn me" subtitle="A heads-up before time runs out" />
      <GlassCard>
        <DurationPicker testIDPrefix="warning" presets={warningPresets} allowCustom={false} valueSeconds={form.warningThresholdSeconds} onChange={(v) => setForm((f) => ({ ...f, warningThresholdSeconds: v }))} />
        {errors.warningThresholdSeconds ? (
          <AugeText variant="caption" color="error" style={styles.error} accessibilityLiveRegion="polite">
            {errors.warningThresholdSeconds}
          </AugeText>
        ) : null}
      </GlassCard>

      <SectionHeader title="When time is up" />
      <GlassCard padded={false}>
        <ListRow
          icon={ShieldAlert}
          title="Restrict the app"
          subtitle={ENFORCEMENT_AVAILABLE ? 'Block it until tomorrow' : 'Saved for later — blocking isn’t available in this version yet'}
          switchValue={form.enforcementEnabled}
          onSwitchChange={(v) => setForm((f) => ({ ...f, enforcementEnabled: v }))}
        />
      </GlassCard>

      <View style={styles.actions}>
        <PrimaryButton testID="limit-save" label={existing ? 'Save changes' : 'Add limit'} size="lg" fullWidth onPress={save} />
        {existing ? (
          <ConfirmButton
            label="Remove app"
            confirmLabel="Tap again to remove"
            fullWidth
            onConfirm={() => {
              removeApp(existing.id);
              router.dismissTo('/limits');
            }}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  appRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  error: { marginTop: spacing.sm },
  actions: { gap: spacing.md, marginTop: spacing.xxl },
});
