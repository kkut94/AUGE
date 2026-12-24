# AUGE — Build Progress

Workflow: one phase at a time → demonstrate it works → only then move on.
Spec changes are recorded in [SPEC_AMENDMENTS.md](SPEC_AMENDMENTS.md).

| Phase | Name | Status |
|---|---|---|
| 0 | Project foundation | ✅ Done |
| 1 | Design system | ✅ Done |
| 2 | UI implementation | ✅ Done |
| 3 | Local data & business logic | ✅ Done (awaiting your on-phone check) |
| 4 | Focus & notifications | ⏳ Next |
| 5 | Android monitoring feasibility | — |
| 6 | Enforcement | — |
| 7 | Schedules & analytics | — |
| 8 | Security & polish | — |
| 9 | Deployment | — |

## Phase 0 — Foundation

Delivered
- Expo SDK 58 + TypeScript (strict, `noUncheckedIndexedAccess`) project.
- Expo Router with routes in `src/app`, five-tab layout, `@/` import alias.
- Production identifier `com.auge.digitalwellbeing`, scheme `auge`.
- `expo-dev-client` + `eas.json` (development / preview / production profiles).
- Jest (`jest-expo`) + React Native Testing Library + Expo Router test renderer.

Verified
- `tsc --noEmit` passes.
- `expo export --platform android` produces a Hermes bundle (all JS compiles for Android).
- `expo-doctor`: 18/20 checks pass; the 2 failures need network access to Expo's servers.

- ✅ Runs on the developer's physical Android phone via Expo Go (Windows 11, `npx expo start --go`).
- Native development build (EAS) not needed until Phase 5; Android Studio is not used.

## Phase 1 — Design system

Delivered
- Colour tokens (light + dark, identical key sets), spacing, radii, type scale (Inter).
- Light / Dark / System theme, persisted across restarts (AsyncStorage), no wrong-theme flash (splash held until hydrated).
- Components: `AugeText`, `GradientBackground`, `GlassCard` (glass / solid / accent),
  `PrimaryButton` (primary / secondary / ghost / danger, loading, disabled),
  `UsageProgress`, `ProgressRing`, `StatCard`, `StatusPill`, `SectionHeader`,
  `SegmentedControl`, `ListRow`, `EmptyState`, `AppIcon`, `SampleDataNotice`,
  `Screen` layout primitive, floating `BottomNavigation`.
- Settings → Appearance: theme, haptics, reduce-motion (all working + persisted).
- Design-system gallery screen (`/design-system`, dev builds only).

Verified
- 61 automated tests pass, including WCAG contrast checks for every text/surface pairing in both themes.
- Integration tests render the real router: tabs navigate, theme change applies and is written to storage.
- Visual check of every component in light and dark (web render), zero console errors.

## Phase 2 — UI implementation

Delivered (all buttons work; numbers are clearly labelled sample data)
- **Onboarding** (6 steps): welcome, how it works, goals, permissions explained (nothing requested yet), choose apps, set budgets. Progress resumes after a restart; replayable from Settings.
- **Home**: greeting, honest "monitoring isn't connected" banner, available-today card, 4 stat cards, app cards, live focus card, start-focus action, daily summary. Empty state + "Explore with sample apps".
- **Limits**: active/paused lists, add button, "blocking isn't available" notice.
- **Add app** (search, duplicate prevention), **New/Edit limit** (preset + custom allowance, warning threshold, restriction toggle, Zod validation with inline errors, remove).
- **App details**: progress ring, allowance/used/remaining, 7-day chart with budget line, settings, edit, pause/resume, remove (confirm), limit-screen preview.
- **Limit reached**: calm screen with budget, used, reset time, return + emergency actions; labelled "Preview" until blocking exists.
- **Emergency access**: 5/10/15/custom, optional reason, commitment friction (Flexible = instant, Balanced = confirm, Strict = confirm + 30s wait). Recorded; original budget untouched.
- **Focus**: presets + custom, ring countdown, start/pause/resume/end, auto-complete, today's history (completed vs ended early).
- **Insights**: Today / Yesterday / 7 / 30 days; stats, usage-by-hour/day chart (tap for values), by-app breakdown, budget adherence, "show numbers as a list".
- **Settings**: appearance, notification preferences, permission/capability status (honest), commitment + emergency config, data & privacy, about.
- Pure, tested logic: budget engine (`src/services/budgets`), focus timer state machine, insights calculations, limit validation.

Verified
- 111 automated tests pass (cold + warm cache). New integration tests drive every flow through the real router: onboarding → home, add/validate/edit/pause/remove a limit, duplicate prevention, emergency access per commitment mode, focus lifecycle, insights ranges.
- Bug found & fixed by tests: finishing onboarding stacked a second Home screen (Back would show a duplicate). A regression test now asserts a single Home.
- Android Hermes bundle builds (7.5 MB). All 13 screens screenshotted in light + dark, zero console errors.
- ✅ Runs on the physical Android phone via Expo Go (fresh clone at `C:\dev\auge`).

## Phase 3 — Local data & business logic

Delivered
- **SQLite database** (`expo-sqlite`, works in Expo Go) with every spec §17.2 table: apps, limits, usage records, focus sessions, schedules, schedule apps, emergency access, daily summaries. Foreign keys, CHECK/UNIQUE constraints and indexes.
- **Migrations** (`src/services/database/migrations.ts`): versioned, append-only, each in a transaction; a failed migration rolls back; a database from a newer app version is refused instead of damaged.
- **Repositories** (`src/services/database/repositories/`): apps & limits (atomic add, no duplicates, edit, pause, remove), usage (midnight splitting, de-duplicated retries, daily and hourly totals), focus sessions, emergency grants, delete-all.
- **Honest usage by default**: used time comes from `usage_records`, which nothing fills until Phase 5 — so it shows 0 with a clear "No usage recorded yet" note, status *No usage access*, and Home/Insights refuse to claim "on track" or "100% within budget". Sample numbers are now an explicit, labelled **Settings → Show sample usage** switch (also offered from Insights).
- **Budget reset at local midnight**: usage is stored per local date; a session crossing midnight is split between the two days; the app reloads its data when the date changes or it returns to the foreground.
- **History is kept**: removing an app keeps its usage history (disabled, not deleted); re-adding it restores the history.
- **Upgrade path**: Phase 2 data on your phone is imported into SQLite once, then the old copy is removed. Sample view stays on so nothing looks different until you choose.
- **Delete all AUGE data** (Settings, tap twice) — real deletion of every table.
- Startup waits for the database; if it can't open, a calm error screen with "Try again" (data untouched).
- Lint (`expo lint`) set up and added to `npm run verify`; 11 issues fixed.
- Fix: hourly chart axis labels were cut off ("1..") — now read 12a · 6a · 12p · 6p.

Verified
- 139 automated tests pass (cold + warm). Repository and migration tests run real SQL on a real SQLite engine (Node's built-in SQLite). Integration tests use the same database through the real router: persistence across relaunch, honest zero usage, recorded usage driving the budget with midnight split, Phase 2 import, delete-all.
- Typecheck + lint clean. Android Hermes bundle builds (7.7 MB).
- Web: database runs in the browser (cross-origin isolated); a full page reload keeps all data; light + dark screenshots, no console errors.

## Known limitations
- Android live blur is not used (needs every screen wrapped in a blur target); glass is simulated with translucency — spec §4.4 fallback.
- No usage is recorded until the Android monitoring module (Phase 5); sample usage is opt-in and labelled.
- Schedules tables exist but the Schedules UI is Phase 7.
- Export data is not built yet (row says so).
- A running focus session is in memory only; persistence across restarts is Phase 4 (timer is already timestamp-based).
- Insights custom date range deferred to Phase 7 (charts).
- No real usage monitoring or blocking (Phases 5–6); the UI says so everywhere it matters.
