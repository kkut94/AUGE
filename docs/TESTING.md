# Testing

```bash
npm run verify   # typecheck + all tests
```

| Layer | Where | What |
|---|---|---|
| Unit | `src/**/__tests__/*.test.ts` | Pure logic: durations, theme resolution, WCAG contrast |
| Store | `src/stores/__tests__` | Persistence + rehydration (simulated app restart) |
| Integration | `src/__tests__/navigation.test.tsx` | Real router: tabs, theme switching, persistence |
| Integration | `src/__tests__/phase2.test.tsx` | Every Phase 2 user flow end-to-end |
| Database | `src/services/database/__tests__` | Migrations + repositories on a real SQLite engine |
| Integration | `src/__tests__/phase3.test.tsx` | Persistence, honest usage, midnight split, upgrade import, delete-all |
| Device | Manual, physical Android phone | See checklists per phase in PROGRESS.md |

Test environment notes (SDK 58):
- Reanimated 4 uses its own Jest resolver (`react-native-reanimated/jest/resolver`).
- AsyncStorage uses the official in-memory mock (`jest.setup.ts`).
- `lucide-react-native` is mapped to its CommonJS build for Jest.
- A cold Jest cache makes the first router render slow; async queries use a 10s timeout (`jest.setup.ts`).
- Testing Library 14 events are **async**: always `await fireEvent.…` inside `act` (see helpers in `phase2.test.tsx`).
- expo-sqlite is native-only, so `jest.setup.ts` swaps `openExpoDatabase` for Node's built-in SQLite (`node:sqlite`, Node 22+). Each test calls `resetDatabaseForTesting()` for a fresh in-memory database.
- `npm run verify` = typecheck + lint + tests. Offline lint: `EXPO_OFFLINE=1 npm run verify`.
