import { useSyncExternalStore } from 'react';

import { usePreferencesStore } from '@/stores/preferencesStore';

type PersistApi = { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void };

function useHydratedOne(api: PersistApi): boolean {
  // Subscribe to the store's own hydration signal; no effect-driven state needed.
  return useSyncExternalStore(api.onFinishHydration, api.hasHydrated, api.hasHydrated);
}

/** True once persisted preferences have been read from disk. */
export function usePreferencesHydrated(): boolean {
  return useHydratedOne(usePreferencesStore.persist);
}

/** Alias kept for the root layout: preferences are the only persisted Zustand store. */
export const useStoresHydrated = usePreferencesHydrated;
