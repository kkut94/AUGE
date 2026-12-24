import { Redirect } from 'expo-router';

import { usePreferencesStore } from '@/stores/preferencesStore';

/** Entry route: first-time users go through onboarding (spec §16). */
export default function Index() {
  const done = usePreferencesStore((s) => s.hasCompletedOnboarding);
  return <Redirect href={done ? '/home' : '/onboarding'} />;
}
