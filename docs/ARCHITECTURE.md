# Architecture

## Layers (spec §18.1)
1. **Presentation** — `src/app` (routes) + `src/components` (design system). No business logic.
2. **State** — Zustand stores in `src/stores`. One source of truth per concern.
3. **Business logic** — `src/services` (budget engine, reset engine…, Phase 3).
4. **Persistence** — SQLite for structured data (Phase 3); AsyncStorage for small preferences.
5. **Native Android** — local Expo module in Kotlin (Phase 5), typed interface in `src/native`.

## Navigation
Expo Router (file-based). Root `Stack` → `(tabs)` group with a JS `Tabs`
navigator and a custom floating tab bar (`BottomNavigation`). Modals and detail
screens are pushed on the root stack.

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
