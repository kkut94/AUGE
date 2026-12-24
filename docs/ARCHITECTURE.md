# Architecture

## Layers (spec §18.1)
1. **Presentation** — `src/app` (routes) + `src/components` (design system). No business logic.
2. **State** — Zustand stores in `src/stores`. One source of truth per concern.
3. **Business logic** — `src/services` (budget engine, reset engine…, Phase 3).
4. **Persistence** — SQLite for structured data (Phase 3); AsyncStorage for small preferences.
5. **Native Android** — local Expo module in Kotlin (Phase 5), typed interface in `src/native`.

## Data flow (Phase 3)
```
 SQLite (expo-sqlite, auge.db)                    AsyncStorage
   migrations.ts → repositories/*                  preferencesStore (settings only)
            │                                           │
     stores/dataStore.ts  (write to SQLite, then re-read) │
            │                                           │
            └──────────────> features/app-limits/useLimits.ts <──┘
                               │  usage mode: recorded (default) | sample (opt-in)
                               ├─> budgetEngine.deriveLimitStatus ─> screens
                               └─> useUsageSeries ─> insightsData.buildInsights ─> charts
```
- SQLite is the source of truth; the Zustand data store is a read cache that is
  reloaded after every write, at local midnight and when the app returns to the foreground.
- Repositories take a small `SqlDatabase` interface (`services/database/types.ts`).
  The app passes expo-sqlite; tests pass Node's built-in SQLite, so the same SQL is tested.
- Phase 5's native monitor only needs to call `recordUsage()`; screens won't change.
Pure logic lives outside React and is unit-tested: `services/budgets/budgetEngine.ts`,
`features/focus/focusTimer.ts`, `features/insights/insightsData.ts`, `features/app-limits/limitSchema.ts`.

## Navigation
Expo Router (file-based). Root `Stack` → `(tabs)` group with a JS `Tabs`
navigator and a custom floating tab bar (`BottomNavigation`). Modals and detail
screens are pushed on the root stack. The stack is anchored on `(tabs)` (`unstable_settings.anchor`) so
a screen opened directly always has the tabs beneath it; use `router.dismissTo('/home')` — not `replace` —
to return to a tab, or a duplicate tab stack is created.

## Theme flow
`preferencesStore.themePreference` (persisted) + OS colour scheme →
`resolveColorScheme()` → `ThemeProvider` → `useTheme()` in components.
The splash screen stays visible until fonts load and preferences hydrate,
so the first frame is always in the right theme.

## Key decisions
| Decision | Why |
|---|---|
| Expo SDK 58, development builds | Native Kotlin modules needed later; Expo Go can't load them |
| Expo Router JS tabs + custom bar | Spec requires a floating glass bar; native tabs can't be styled this way |
| Zustand | Tiny, no boilerplate, built-in persistence |
| Simulated glass on Android | See SPEC_AMENDMENTS A-002 |
| Inter per-weight families | Android ignores `fontWeight` for custom fonts |
