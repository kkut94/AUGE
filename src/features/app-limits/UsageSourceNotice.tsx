import { Hourglass } from 'lucide-react-native';

import { InfoBanner, SampleDataNotice } from '@/components';

import { MONITORING_AVAILABLE, useUsageMode } from './useLimits';

/**
 * Says where the usage numbers next to it come from (spec rule: never present
 * sample data as real, never fake monitoring). Renders nothing once real
 * monitoring is connected and sample mode is off.
 */
export function UsageSourceNotice({ sampleMessage }: { sampleMessage?: string }) {
  const mode = useUsageMode();
  if (mode === 'sample') return <SampleDataNotice message={sampleMessage} />;
  if (MONITORING_AVAILABLE) return null;
  return (
    <InfoBanner
      icon={Hourglass}
      tone="neutral"
      title="No usage recorded yet"
      message="AUGE can't read app usage in this version, so used time shows 0. Your limits, extensions and focus sessions are saved on this phone."
    />
  );
}
