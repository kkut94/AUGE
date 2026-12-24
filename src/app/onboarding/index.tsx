import { useRouter } from 'expo-router';
import { ArrowLeft, BarChart3, Bell, Eye, Hourglass, ShieldCheck, Sliders, Target } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppIcon,
  AugeText,
  Chip,
  ChipRow,
  DurationPicker,
  GlassCard,
  GradientBackground,
  IconButton,
  PrimaryButton,
  SampleDataNotice,
} from '@/components';
import { budgetPresets } from '@/features/app-limits/limitSchema';
import { sampleCatalog } from '@/features/sample/sampleCatalog';
import { useSampleStore } from '@/features/sample/sampleStore';
import { usePreferencesStore, type Goal } from '@/stores/preferencesStore';
import { radii, screenPadding, spacing, useTheme } from '@/theme';

const STEPS = 6;

const goals: { value: Goal; label: string }[] = [
  { value: 'social', label: 'Reduce social media' },
  { value: 'study', label: 'Focus on studying' },
  { value: 'work', label: 'Better work concentration' },
  { value: 'sleep', label: 'Improve sleep routine' },
  { value: 'habits', label: 'Healthier digital habits' },
];

const howItWorks = [
  { icon: Sliders, title: 'Set app budgets', text: 'Choose a daily allowance for each distracting app.' },
  { icon: Eye, title: 'Monitor usage', text: 'AUGE keeps track of time spent in those apps.' },
  { icon: Bell, title: 'Receive warnings', text: 'A gentle heads-up before your time runs out.' },
  { icon: ShieldCheck, title: 'Supported restrictions', text: 'Where your phone allows it, AUGE can step in when time is up.' },
  { icon: BarChart3, title: 'Review progress', text: 'Honest insights from your own recorded data.' },
];

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const step = usePreferencesStore((s) => s.onboardingStep);
  const setStep = usePreferencesStore((s) => s.setOnboardingStep);
  const selectedGoals = usePreferencesStore((s) => s.goals);
  const setGoals = usePreferencesStore((s) => s.setGoals);
  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);
  const addApp = useSampleStore((s) => s.addApp);

  const [selected, setSelected] = useState<string[]>([]);
  const [budgets, setBudgets] = useState<Record<string, number>>({});

  const go = (n: number) => setStep(Math.max(0, Math.min(STEPS - 1, n)));
  const finish = () => {
    for (const pkg of selected) {
      const app = sampleCatalog.find((c) => c.packageName === pkg);
      if (app) addApp(app, { dailyBudgetSeconds: budgets[pkg] ?? 30 * 60, warningThresholdSeconds: 5 * 60, enforcementEnabled: true });
    }
    completeOnboarding();
    // The tabs are already anchored underneath — reveal them instead of pushing a second copy.
    router.dismissTo('/home');
  };

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  let body: React.ReactNode;
  let primary: { label: string; onPress: () => void };
  let secondary: { label: string; onPress: () => void } | null = null;

  switch (step) {
    case 0:
      body = (
        <View style={styles.hero}>
          <View style={[styles.logo, { backgroundColor: colors.primarySoft }]}>
            <Eye size={44} color={colors.primary} strokeWidth={1.8} />
          </View>
          <AugeText variant="label" color="primaryStrong" style={styles.wordmark}>
            AUGE
          </AugeText>
          <AugeText variant="title" align="center">
            Welcome to AUGE.
          </AugeText>
          <AugeText variant="body" color="textSecondary" align="center">
            Take control of your time. Build better digital habits.
          </AugeText>
        </View>
      );
      primary = { label: 'Get started', onPress: () => go(1) };
      break;
    case 1:
      body = (
        <>
          <StepTitle title="How AUGE works" subtitle="Five simple ideas." />
          <GlassCard contentStyle={styles.stack}>
            {howItWorks.map(({ icon: Icon, title, text }) => (
              <View key={title} style={styles.howRow}>
                <View style={[styles.howIcon, { backgroundColor: colors.primarySoft }]}>
                  <Icon size={20} color={colors.primary} />
                </View>
                <View style={styles.flex}>
                  <AugeText variant="bodyStrong">{title}</AugeText>
                  <AugeText variant="caption" color="textSecondary">
                    {text}
                  </AugeText>
                </View>
              </View>
            ))}
          </GlassCard>
        </>
      );
      primary = { label: 'Continue', onPress: () => go(2) };
      break;
    case 2:
      body = (
        <>
          <StepTitle title="What brings you here?" subtitle="Optional — pick any that fit. You can change this later." />
          <ChipRow>
            {goals.map((g) => (
              <Chip key={g.value} role="checkbox" label={g.label} selected={selectedGoals.includes(g.value)} onPress={() => setGoals(toggle(selectedGoals, g.value))} />
            ))}
          </ChipRow>
        </>
      );
      primary = { label: 'Continue', onPress: () => go(3) };
      secondary = { label: 'Skip', onPress: () => go(3) };
      break;
    case 3:
      body = (
        <>
          <StepTitle title="Permissions" subtitle="AUGE only asks for what a feature needs, when it needs it." />
          <View style={styles.stack}>
            <PermissionCard icon={Hourglass} name="Usage access" required="Required for monitoring" why="Lets AUGE see how long you spend in the apps you choose — nothing else." />
            <PermissionCard icon={Bell} name="Notifications" required="Optional" why="Warnings before your time runs out and focus-session reminders." />
          </View>
          <SampleDataNotice message="Nothing is requested yet. AUGE will ask for each permission when monitoring and notifications are switched on in a later update." />
        </>
      );
      primary = { label: 'Continue', onPress: () => go(4) };
      break;
    case 4:
      body = (
        <>
          <StepTitle title="Choose apps to watch" subtitle="Pick the apps that pull you in most." />
          <SampleDataNotice message="Sample app list — your real installed apps appear once monitoring is connected." />
          <GlassCard padded={false} style={styles.gapTop}>
            {sampleCatalog.map((app, i) => {
              const on = selected.includes(app.packageName);
              return (
                <Pressable
                  key={app.packageName}
                  testID={`onboarding-app-${app.packageName}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={app.appName}
                  onPress={() => setSelected(toggle(selected, app.packageName))}
                  style={[styles.appRow, i < sampleCatalog.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }]}>
                  <AppIcon name={app.appName} size={38} />
                  <View style={styles.flex}>
                    <AugeText variant="bodyStrong">{app.appName}</AugeText>
                    <AugeText variant="caption" color="textSecondary">
                      {app.category}
                    </AugeText>
                  </View>
                  <View style={[styles.check, { borderColor: on ? colors.primary : colors.divider, backgroundColor: on ? colors.primary : 'transparent' }]}>
                    {on ? <AugeText variant="label" color="onPrimary">✓</AugeText> : null}
                  </View>
                </Pressable>
              );
            })}
          </GlassCard>
        </>
      );
      primary = { label: selected.length ? `Continue with ${selected.length}` : 'Continue', onPress: () => go(5) };
      secondary = { label: 'Skip for now', onPress: () => go(5) };
      break;
    default:
      body = (
        <>
          <StepTitle title="Set daily budgets" subtitle="How much time feels right each day? Adjust anytime." />
          {selected.length === 0 ? (
            <GlassCard>
              <AugeText variant="body" color="textSecondary">
                No apps selected. You can add apps from the Limits tab whenever you're ready.
              </AugeText>
            </GlassCard>
          ) : (
            <View style={styles.stack}>
              {selected.map((pkg) => {
                const app = sampleCatalog.find((c) => c.packageName === pkg)!;
                return (
                  <GlassCard key={pkg} contentStyle={styles.stack}>
                    <View style={styles.appHeader}>
                      <AppIcon name={app.appName} size={36} />
                      <AugeText variant="subheading">{app.appName}</AugeText>
                    </View>
                    <DurationPicker
                      testIDPrefix={`budget-${pkg}`}
                      presets={budgetPresets.filter((p) => p >= 15 * 60 && p <= 120 * 60)}
                      valueSeconds={budgets[pkg] ?? 30 * 60}
                      onChange={(v) => setBudgets((b) => ({ ...b, [pkg]: v }))}
                    />
                  </GlassCard>
                );
              })}
            </View>
          )}
        </>
      );
      primary = { label: 'Finish setup', onPress: finish };
  }

  return (
    <GradientBackground>
      <View style={[styles.top, { paddingTop: insets.top + spacing.md }]}>
        {step > 0 ? <IconButton icon={ArrowLeft} label="Previous step" onPress={() => go(step - 1)} /> : <View style={styles.spacer} />}
        <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i <= step ? colors.primary : colors.track, width: i === step ? 22 : 8 }]} />
          ))}
        </View>
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, step === 0 && styles.centered]} showsVerticalScrollIndicator={false}>
        {body}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        <PrimaryButton testID="onboarding-primary" label={primary.label} onPress={primary.onPress} size="lg" fullWidth icon={step === STEPS - 1 ? Target : undefined} />
        {secondary ? <PrimaryButton label={secondary.label} onPress={secondary.onPress} variant="ghost" fullWidth /> : null}
      </View>
    </GradientBackground>
  );
}

function StepTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.stepTitle}>
      <AugeText variant="title" accessibilityRole="header">
        {title}
      </AugeText>
      <AugeText variant="body" color="textSecondary">
        {subtitle}
      </AugeText>
    </View>
  );
}

function PermissionCard({ icon: Icon, name, required, why }: { icon: typeof Bell; name: string; required: string; why: string }) {
  const { colors } = useTheme();
  return (
    <GlassCard contentStyle={styles.howRow}>
      <View style={[styles.howIcon, { backgroundColor: colors.primarySoft }]}>
        <Icon size={20} color={colors.primary} />
      </View>
      <View style={styles.flex}>
        <AugeText variant="bodyStrong">{name}</AugeText>
        <AugeText variant="label" color="primaryStrong">
          {required}
        </AugeText>
        <AugeText variant="caption" color="textSecondary">
          {why}
        </AugeText>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: screenPadding },
  spacer: { width: 44, height: 44 },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { height: 8, borderRadius: radii.pill },
  content: { padding: screenPadding, paddingBottom: spacing.xxxl, gap: spacing.md },
  centered: { flexGrow: 1, justifyContent: 'center' },
  hero: { alignItems: 'center', gap: spacing.md },
  logo: { width: 96, height: 96, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  wordmark: { letterSpacing: 6 },
  stepTitle: { gap: spacing.xs, marginBottom: spacing.md },
  stack: { gap: spacing.md },
  howRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  howIcon: { width: 40, height: 40, borderRadius: radii.xs + 4, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, minHeight: 60 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  appHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  gapTop: { marginTop: spacing.sm },
  footer: { paddingHorizontal: screenPadding, paddingTop: spacing.md, gap: spacing.xs },
});
