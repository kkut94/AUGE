# Specification Amendments

The AUGE master specification is the source of truth. Any refinement made
during development is recorded here (and should be folded into the spec
document) so design and behaviour never drift silently.

## A-001 · Colour tokens refined for accessibility (Phase 1)
Spec §4.3 permits refinement. Changes were driven by automated WCAG contrast tests
(`src/theme/__tests__/theme.test.ts`).

| Token (light) | Spec | Now | Why |
|---|---|---|---|
| primary | #9870E8 | #946BE6 | Reach 3:1 (graphics) on secondary background |
| textSecondary | #77758A | #636177 | 4.5:1 text contrast on all light surfaces |
| textMuted | #A3A0B1 | #858296 | 3:1 minimum; incidental text only |
| success | #69B99A | #2A7356 | 4.5:1 for status text |
| warning | #E9B76E | #8C5E14 | 4.5:1 for status text |
| error | #E47C91 | #B23D57 | 4.5:1 for status text |
| textMuted (dark) | #827D98 | #8D88A3 | 4.5:1 on dark cards |

New tokens: `primaryStrong` (accent-coloured text), `onPrimary`, `primarySoft`,
`successSoft/warningSoft/errorSoft` (chip backgrounds),
`successFill/warningFill/errorFill` (brighter colours for progress bars),
`glassFill/glassBorder/glassHighlight`, `track`, `overlay`, `shadow`.
Filled buttons use a deeper `button` gradient so white text passes 4.5:1.

## A-002 · Glassmorphism on Android (Phase 1)
Expo SDK 58's Android blur requires wrapping blurred content in a
`BlurTargetView`. Cards therefore use translucent layered surfaces on all
platforms; live blur is used only for the tab bar on iOS/web (spec §4.4 fallback).

## A-003 · Native code location (Phase 0)
Spec §18.2 lists `src/native/android/`. With Continuous Native Generation the
`android/` folder is generated, so Kotlin will live in a local Expo module
(`modules/`) and `src/native/` holds its typed JS interface (Phase 5).

## A-004 · Developer-only design gallery (Phase 1)
Added `/design-system` route, shown in Settings only in development builds.

## A-005 · Phase 2 decisions
- **Sample data store** (`src/features/sample`) is persisted to AsyncStorage *temporarily* so the app can be tested on a phone across restarts. Screens read through `src/features/app-limits/useLimits.ts`, the single swap point for SQLite (Phase 3) and real usage (Phase 5).
- **Commitment mode is global** (Settings) rather than per limit. The `app_limits.commitment_mode` column from §17.2 remains available if per-app modes are wanted later.
- **Emergency access = temporary permission** (status *Temporarily allowed* until expiry), not an increase to the daily allowance (§11.3 allows either). Strict-mode wait defaults to 30 s.
- **Destructive actions use a tap-twice confirm button** instead of a native dialog, so behaviour is identical on every platform and with screen readers.
- **Limit-reached screen** is reachable as a labelled *Preview* from App details until Phase 6 can show it for real.
- **"Time saved" stat omitted** from Home: no defensible calculation exists yet (§6.2). Replaced by *Apps on track*.
- **Insights custom date range** deferred to Phase 7.
- **New tokens:** `onPrimaryTrack`.

## A-006 · Phase 3 decisions
- **Usage defaults to recorded (honest zero).** Until Phase 5 nothing records usage, so screens show 0, status *No usage access*, and Home/Insights hide "on track"/adherence claims. Sample usage is an opt-in, always-labelled preference (`showSampleUsage`). Sample numbers are generated on the fly and **never written to the database**.
- **Usage is stored per local date** and sessions crossing midnight are split, so budgets reset at local midnight (§7.3) and DST days are handled by calendar arithmetic.
- **Removing an app keeps its usage history**: the app row is disabled (`usage_records` FK is `ON DELETE RESTRICT`); its limit, extensions and schedule links are deleted. Re-adding restores the history. "Delete all AUGE data" removes everything.
- **Schema additions to §17.2:** `monitored_apps.category`; `local_date` on `focus_sessions` and `emergency_access` (fast per-day queries); `UNIQUE(app, started_at, source)` on `usage_records` so the native collector can retry safely.
- **Phase 2 → 3 upgrade:** the AsyncStorage sample store is imported once and deleted.
- **Web:** expo-sqlite needs `metro.config.js` (wasm + cross-origin isolation headers) and uses non-exclusive transactions on web only. Android is unaffected.
