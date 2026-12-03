import { useEffect, useState } from 'react';

import { usePreferencesStore } from '@/stores/preferencesStore';

/**
 * True once persisted preferences have been read from disk. The splash
 * screen stays up until then, so the user never sees the wrong theme flash.
 */
export function usePreferencesHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => usePreferencesStore.persist.hasHydrated());

  useEffect(() => {
    const unsub = usePreferencesStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(usePreferencesStore.persist.hasHydrated());
    return unsub;
  }, []);

  return hydrated;
}
