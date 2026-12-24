import { useEffect, useState } from 'react';

import { useSampleStore } from '@/features/sample/sampleStore';
import { usePreferencesStore } from '@/stores/preferencesStore';

type PersistApi = { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void };

function useHydratedOne(api: PersistApi): boolean {
  const [hydrated, setHydrated] = useState(() => api.hasHydrated());
  useEffect(() => {
    const unsub = api.onFinishHydration(() => setHydrated(true));
    setHydrated(api.hasHydrated());
    return unsub;
  }, [api]);
  return hydrated;
}

/** True once persisted preferences have been read from disk. */
export function usePreferencesHydrated(): boolean {
  return useHydratedOne(usePreferencesStore.persist);
}

/**
 * True once every persisted store is loaded. The splash screen stays up until
 * then, so the first frame is never in the wrong theme or the wrong route.
 */
export function useStoresHydrated(): boolean {
  const prefs = useHydratedOne(usePreferencesStore.persist);
  const sample = useHydratedOne(useSampleStore.persist);
  return prefs && sample;
}
