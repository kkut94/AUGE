# AUGE

> Keep an eye on your time.

AUGE is a digital-wellbeing app for Android (iOS later) that helps people set
daily budgets for distracting apps, run focus sessions, and review honest
usage insights. Built with **Expo SDK 58 · React Native 0.88 · TypeScript**.

The product specification is the source of truth — see `docs/` and
[`docs/PROGRESS.md`](docs/PROGRESS.md) for what is built so far.

## Requirements (Windows 11)

- Node.js 22 LTS
- Git
- For running on your phone: **Android Studio** (for the Android SDK + `adb`)
  *or* an [Expo account](https://expo.dev) to build in the cloud with EAS.
- A physical Android phone with **Developer options → USB debugging** enabled.

## Setup

```bash
npm install
```

## Run

AUGE uses native modules, so it runs in a **development build**, not Expo Go.

**Option A — build locally (Android Studio installed, phone plugged in via USB):**

```bash
npx expo run:android
```

**Option B — build in the cloud with EAS, then install the APK on your phone:**

```bash
npx eas-cli@latest build --profile development --platform android
```

After the development build is installed once, day-to-day work only needs:

```bash
npx expo start --dev-client
```

**Quick UI preview in a browser** (no phone needed; native features unavailable):

```bash
npx expo start --web
```

## Quality checks

```bash
npm run typecheck   # TypeScript
npm test            # unit + integration tests
npm run verify      # both
```

## Project layout

```text
src/
  app/          Routes (Expo Router). Every file is a screen.
    (tabs)/     Home · Limits · Focus · Insights · Settings
  components/   Reusable design-system components
  theme/        Colour, type, spacing, radius tokens + ThemeProvider
  stores/       Zustand stores (persisted preferences)
  hooks/        Shared React hooks
  utils/        Pure helpers (duration formatting, haptics)
  features/     Feature modules (filled from Phase 2 onward)
  services/     Business logic & persistence (Phase 3+)
  native/       JS side of native Android integration (Phase 5+)
docs/           Architecture, design system, testing, progress
```

Native `android/` and `ios/` folders are **generated** (`npx expo prebuild`) and
are not committed — configure native behaviour through `app.json` and config
plugins.
