import { LATEST_SCHEMA_VERSION, getSchemaVersion, migrate, migrations, type Migration } from '../migrations';
import { openNodeDatabase } from '../testing/nodeDatabase';

describe('migrations (spec §17.4)', () => {
  it('creates every spec table on a fresh database', async () => {
    const db = openNodeDatabase();
    expect(await migrate(db)).toEqual({ from: 0, to: LATEST_SCHEMA_VERSION });
    const tables = (await db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'")).map((t) => t.name);
    expect(tables).toEqual(
      expect.arrayContaining([
        'app_limits',
        'daily_summaries',
        'emergency_access',
        'focus_sessions',
        'monitored_apps',
        'schedule_apps',
        'schedules',
        'usage_records',
      ]),
    );
  });

  it('is idempotent — running again changes nothing', async () => {
    const db = openNodeDatabase();
    await migrate(db);
    expect(await migrate(db)).toEqual({ from: LATEST_SCHEMA_VERSION, to: LATEST_SCHEMA_VERSION });
  });

  it('rolls back a failing migration and keeps the previous version', async () => {
    const db = openNodeDatabase();
    await migrate(db);
    const broken: Migration[] = [
      ...migrations,
      { version: LATEST_SCHEMA_VERSION + 1, name: 'broken', sql: 'CREATE TABLE half_done (x); THIS IS NOT SQL;' },
    ];
    await expect(migrate(db, broken)).rejects.toThrow();
    expect(await getSchemaVersion(db)).toBe(LATEST_SCHEMA_VERSION);
    expect(await db.first("SELECT name FROM sqlite_master WHERE name = 'half_done'")).toBeNull();
  });

  it('refuses to open a database written by a newer app version', async () => {
    const db = openNodeDatabase();
    await db.exec('PRAGMA user_version = 999');
    await expect(migrate(db)).rejects.toThrow(/newer/);
  });

  it('enforces foreign keys, CHECK and UNIQUE constraints', async () => {
    const db = openNodeDatabase();
    await migrate(db);
    await expect(
      db.run(
        "INSERT INTO app_limits (id, monitored_app_id, daily_budget_seconds, created_at, updated_at) VALUES ('l', 'missing', 600, 0, 0)",
      ),
    ).rejects.toThrow(/FOREIGN KEY/);
    await db.run("INSERT INTO monitored_apps (id, package_name, app_name, created_at, updated_at) VALUES ('a', 'com.x', 'X', 0, 0)");
    await expect(
      db.run("INSERT INTO app_limits (id, monitored_app_id, daily_budget_seconds, created_at, updated_at) VALUES ('l', 'a', 0, 0, 0)"),
    ).rejects.toThrow(/CHECK/);
    await expect(
      db.run("INSERT INTO monitored_apps (id, package_name, app_name, created_at, updated_at) VALUES ('b', 'com.x', 'Y', 0, 0)"),
    ).rejects.toThrow(/UNIQUE/);
  });
});
