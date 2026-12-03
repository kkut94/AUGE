import { Redirect } from 'expo-router';

/** Entry route. Onboarding gating is added in Phase 2. */
export default function Index() {
  return <Redirect href="/home" />;
}
