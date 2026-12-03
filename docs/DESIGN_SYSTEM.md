# AUGE Design System

All visual decisions come from tokens in `src/theme`. Screens never hardcode
colours, font sizes, radii or spacing.

## Using the theme
```tsx
import { useTheme, spacing, radii } from '@/theme';
const { colors, gradients } = useTheme();
```
Use `AugeText` for all text: `<AugeText variant="heading" color="textSecondary">`.

## Colour rules
- `text` / `textSecondary` — any text. `textMuted` — incidental text only.
- `primary` — fills, icons, progress. **Never** for small text; use `primaryStrong`.
- Status: text uses `success|warning|error`; bars use `*Fill`; chip backgrounds use `*Soft`.
- Status is never colour-only: `StatusPill` always shows icon + label.

## Type scale (Inter)
display 44 · title 28 · heading 20 · subheading 16 · body 15 · bodyStrong 15 · caption 13 · label 12

## Shape & spacing
Radii: sm 16 · md 22 · lg 28 · button 20 · pill.
Spacing: 2 · 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48. Screen padding 20, card gap 12.

## Components
| Component | Use for |
|---|---|
| `Screen` | Every screen: gradient bg, safe areas, title, tab-bar clearance |
| `GlassCard` | Surfaces. `tone`: glass / solid / accent. `onPress` makes it a button |
| `PrimaryButton` | All buttons. 48dp min height |
| `UsageProgress` / `ProgressRing` | Budgets, focus timer |
| `StatCard`, `StatusPill`, `SectionHeader`, `ListRow`, `SegmentedControl` | Layout blocks |
| `EmptyState` | Empty, error and permission-missing states (with recovery action) |
| `SampleDataNotice` | Mandatory wherever placeholder data is displayed |
| `AppIcon` | App icons with monogram fallback |

Preview everything in a dev build: **Settings → Developer → Design system**.

## Dark mode
Dark is a separate palette, not an inversion: lighter elevated surfaces and faint
borders replace shadows. Both palettes must have identical keys (enforced by tests).
