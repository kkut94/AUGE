import { localDateKey } from '@/utils/localDate';

import { migrate } from '../migrations';
import {
  deleteAllData,
  grantEmergency,
  insertFocusSession,
  listEmergencyGrants,
  listFocusSessions,
} from '../repositories/activityRepository';
import { addAppWithLimit, listApps, removeApp, updateLimit } from '../repositories/appsRepository';
import { dailyUsage, hourlyUsage, recordUsage, splitAtLocalMidnight } from '../repositories/usageRepository';
import { openNodeDatabase } from '../testing/nodeDatabase';
import type { SqlDatabase } from '../types';

const NOW = new Date(2026, 11, 24, 15, 0).getTime(); // 3 pm local
const MIN = 60_000;
const insta = { packageName: 'com.instagram.android', appName: 'Instagram', category: 'Social' };
const limit = { dailyBudgetSeconds: 1800, warningThresholdSeconds: 300, enforcementEnabled: true };

let db: SqlDatabase;
beforeEach(async () => {
  db = openNodeDatabase();
  await migrate(db);
});

describe('apps & limits', () => {
  it('adds an app with its limit and reads it back', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    const [app] = await listApps(db);
    expect(app).toMatchObject({ id, packageName: 'com.instagram.android', appName: 'Instagram', category: 'Social', dailyBudgetSeconds: 1800, warningThresholdSeconds: 300, enforcementEnabled: true, isPaused: false });
  });

  it('never creates duplicates for the same package', async () => {
    const a = await addAppWithLimit(db, insta, limit, NOW);
    const b = await addAppWithLimit(db, insta, { ...limit, dailyBudgetSeconds: 600 }, NOW);
    expect(b).toBe(a);
    expect(await listApps(db)).toHaveLength(1);
    expect((await listApps(db))[0]!.dailyBudgetSeconds).toBe(1800);
  });

  it('rolls back the whole add when the limit is invalid', async () => {
    await expect(addAppWithLimit(db, insta, { ...limit, dailyBudgetSeconds: 5 }, NOW)).rejects.toThrow(/CHECK/);
    expect(await db.first('SELECT id FROM monitored_apps')).toBeNull();
  });

  it('updates and pauses a limit without touching recorded usage', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    await recordUsage(db, { appId: id, startedAt: NOW - 20 * MIN, endedAt: NOW - 10 * MIN, source: 'test' }, NOW);
    await updateLimit(db, id, { dailyBudgetSeconds: 3600, isPaused: true }, NOW);
    expect((await listApps(db))[0]).toMatchObject({ dailyBudgetSeconds: 3600, isPaused: true });
    const today = localDateKey(NOW);
    expect(await dailyUsage(db, today, today)).toEqual([{ appId: id, localDate: today, seconds: 600 }]);
  });

  it('reports editing an app that no longer exists', async () => {
    await expect(updateLimit(db, 'nope', { isPaused: true }, NOW)).rejects.toThrow(/no longer monitored/);
  });

  it('removing an app with history keeps the history; re-adding restores it', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    await recordUsage(db, { appId: id, startedAt: NOW - 10 * MIN, endedAt: NOW, source: 'test' }, NOW);
    await grantEmergency(db, { appId: id, extensionSeconds: 300 }, NOW);
    await removeApp(db, id, NOW);
    expect(await listApps(db)).toHaveLength(0);
    expect(await listEmergencyGrants(db, 0)).toHaveLength(0);
    const today = localDateKey(NOW);
    expect(await dailyUsage(db, today, today)).toHaveLength(1);

    const again = await addAppWithLimit(db, insta, { ...limit, dailyBudgetSeconds: 900 }, NOW);
    expect(again).toBe(id);
    expect((await listApps(db))[0]!.dailyBudgetSeconds).toBe(900);
  });

  it('removing an app with no history deletes it completely', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    await removeApp(db, id, NOW);
    expect(await db.first('SELECT id FROM monitored_apps')).toBeNull();
  });
});

describe('usage', () => {
  it('splits a session that crosses midnight between the two days', () => {
    const before = new Date(2026, 11, 24, 23, 50).getTime();
    const after = new Date(2026, 11, 25, 0, 20).getTime();
    const parts = splitAtLocalMidnight(before, after);
    expect(parts).toHaveLength(2);
    expect(parts[0]!.endedAt).toBe(new Date(2026, 11, 25).getTime());
    expect((parts[0]!.endedAt - parts[0]!.startedAt) / MIN).toBe(10);
    expect((parts[1]!.endedAt - parts[1]!.startedAt) / MIN).toBe(20);
  });

  it('stores split sessions against the right days (the budget resets at midnight)', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    await recordUsage(db, { appId: id, startedAt: new Date(2026, 11, 24, 23, 50).getTime(), endedAt: new Date(2026, 11, 25, 0, 20).getTime(), source: 'test' }, NOW);
    const rows = await dailyUsage(db, '2026-12-24', '2026-12-25');
    expect(rows.find((r) => r.localDate === '2026-12-24')!.seconds).toBe(600);
    expect(rows.find((r) => r.localDate === '2026-12-25')!.seconds).toBe(1200);
  });

  it('ignores the same interval sent twice', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    const input = { appId: id, startedAt: NOW - 5 * MIN, endedAt: NOW, source: 'usage_stats' };
    expect(await recordUsage(db, input, NOW)).toBe(1);
    expect(await recordUsage(db, input, NOW)).toBe(0);
    const today = localDateKey(NOW);
    expect((await dailyUsage(db, today, today))[0]!.seconds).toBe(300);
  });

  it('rejects impossible intervals and unknown apps', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    await expect(recordUsage(db, { appId: id, startedAt: NOW, endedAt: NOW - 1, source: 't' }, NOW)).rejects.toThrow();
    await expect(recordUsage(db, { appId: 'ghost', startedAt: NOW - 1000, endedAt: NOW, source: 't' }, NOW)).rejects.toThrow(/FOREIGN KEY/);
  });

  it('spreads usage across the hours it actually happened in', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    await recordUsage(db, { appId: id, startedAt: new Date(2026, 11, 24, 13, 50).getTime(), endedAt: new Date(2026, 11, 24, 14, 5).getTime(), source: 'test' }, NOW);
    const hours = (await hourlyUsage(db, '2026-12-24'))[id]!;
    expect(hours[13]).toBe(600);
    expect(hours[14]).toBe(300);
    expect(hours.reduce((a, b) => a + b, 0)).toBe(900);
  });
});

describe('focus, emergency access, delete all', () => {
  it('stores finished focus sessions newest first', async () => {
    await insertFocusSession(db, { startedAt: NOW - 30 * MIN, endedAt: NOW - 5 * MIN, plannedDurationSeconds: 1500, completedDurationSeconds: 1500, status: 'completed' }, NOW);
    await insertFocusSession(db, { startedAt: NOW - 4 * MIN, endedAt: NOW, plannedDurationSeconds: 1500, completedDurationSeconds: 240, status: 'ended_early' }, NOW);
    const list = await listFocusSessions(db, NOW - 3_600_000);
    expect(list.map((s) => s.status)).toEqual(['ended_early', 'completed']);
    expect(await listFocusSessions(db, NOW + 1)).toHaveLength(0);
  });

  it('records emergency grants with an expiry and keeps running grants from yesterday', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    const late = new Date(2026, 11, 23, 23, 55).getTime();
    await grantEmergency(db, { appId: id, extensionSeconds: 15 * 60, reason: '  group project  ' }, late);
    const midnight = new Date(2026, 11, 24).getTime();
    const [g] = await listEmergencyGrants(db, midnight);
    expect(g).toMatchObject({ appId: id, extensionSeconds: 900, reason: 'group project', expiresAt: late + 900_000 });
    await expect(grantEmergency(db, { appId: id, extensionSeconds: 0 }, NOW)).rejects.toThrow();
  });

  it('deletes every record', async () => {
    const id = await addAppWithLimit(db, insta, limit, NOW);
    await recordUsage(db, { appId: id, startedAt: NOW - MIN, endedAt: NOW, source: 't' }, NOW);
    await insertFocusSession(db, { startedAt: NOW - MIN, endedAt: NOW, plannedDurationSeconds: 60, completedDurationSeconds: 60, status: 'completed' }, NOW);
    await deleteAllData(db);
    for (const t of ['monitored_apps', 'app_limits', 'usage_records', 'focus_sessions']) {
      expect((await db.first<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))!.n).toBe(0);
    }
  });
});
