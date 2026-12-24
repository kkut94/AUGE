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
import { useDataStore } from '@/stores/dataStore';
import { spacing } from '@/theme';

/** Create a limit (`?packageName=`) or edit one (`?appId=`). */
export default function EditLimitModal() {
  const { appId, packageName } = useLocalSearchParams<{ appId?: string; packageName?: string }>();
  const router = useRouter();
  const existing = useDataStore((s) => s.apps.find((a) => a.id === appId));
  const addApp = useDataStore((s) => s.addApp);
  const updateLimit = useDataStore((s) => s.updateLimit);
  const removeApp = useDataStore((s) => s.removeApp);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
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

  const save = async () => {
    if (saving) return;
    const result = validateLimitForm(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaveError(null);
    setSaving(true);
    try {
      if (existing) {
        await updateLimit(existing.id, result.value);
        router.back();
      } else {
        const id = await addApp(catalogApp, result.value);
        // Close add-app + this modal, land on Limits, then show the new app.
        router.dismissTo('/limits');
        router.push(`/app-details/${id}`);
      }
    } catch {
      setSaveError('Couldn’t save this limit. Nothing was changed — please try again.');
    } finally {
      setSaving(false);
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
        {saveError ? (
          <AugeText variant="caption" color="error" accessibilityRole="alert">
            {saveError}
          </AugeText>
        ) : null}
        <PrimaryButton testID="limit-save" label={existing ? 'Save changes' : 'Add limit'} size="lg" fullWidth loading={saving} onPress={save} />
        {existing ? (
          <ConfirmButton
            label="Remove app"
            confirmLabel="Tap again to remove"
            fullWidth
            onConfirm={async () => {
              await removeApp(existing.id);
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
