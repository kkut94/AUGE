import { SlidersHorizontal } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components';

/** Placeholder — built in Phase 2. */
export default function LimitsScreen() {
  return (
    <Screen title="Limits" subtitle="Set daily budgets for distracting apps.">
      <EmptyState icon={SlidersHorizontal} title="Coming in Phase 2" message="This screen's interface is built in the next phase." />
    </Screen>
  );
}
