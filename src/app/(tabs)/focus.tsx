import { Target } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components';

/** Placeholder — built in Phase 2. */
export default function FocusScreen() {
  return (
    <Screen title="Focus" subtitle="Protect time for what matters.">
      <EmptyState icon={Target} title="Coming in Phase 2" message="This screen's interface is built in the next phase." />
    </Screen>
  );
}
