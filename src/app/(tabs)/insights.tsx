import { BarChart3 } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components';

/** Placeholder — built in Phase 2. */
export default function InsightsScreen() {
  return (
    <Screen title="Insights" subtitle="Understand your digital habits.">
      <EmptyState icon={BarChart3} title="Coming in Phase 2" message="This screen's interface is built in the next phase." />
    </Screen>
  );
}
