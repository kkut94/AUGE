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
