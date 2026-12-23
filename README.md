# AUGE

> Keep an eye on your time.

AUGE is a digital-wellbeing app for Android (iOS later) that helps people set
daily budgets for distracting apps, run focus sessions, and review honest
usage insights. Built with **Expo SDK 58 · React Native 0.88 · TypeScript**.

The product specification is the source of truth — see `docs/` and
[`docs/PROGRESS.md`](docs/PROGRESS.md) for what is built so far.

## Requirements (Windows 11) — no Android Studio needed

- [Node.js 22 LTS](https://nodejs.org) and [Git](https://git-scm.com)
- An Android phone on the **same Wi-Fi** as your PC
- **Expo Go** from the Play Store (for Phases 1–4)
- A free [Expo account](https://expo.dev/signup) (for Phase 5+ cloud builds)

## Setup

```bash
git clone https://github.com/kkut94/AUGE.git
cd AUGE
npm install
```

## Run on your phone

### Now (Phases 1–4): Expo Go

```bash
npx expo start --go
```

Scan the QR code with Expo Go. Code changes appear on the phone instantly.

### Later (Phase 5+): cloud development build with EAS

Usage monitoring needs custom Kotlin code, which Expo Go can't load. EAS
builds the Android app on Expo's servers — still no Android Studio:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
```

Open the link EAS gives you on your phone, install the APK, then run:

```bash
npx expo start --dev-client
```

### Browser preview (no phone)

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
