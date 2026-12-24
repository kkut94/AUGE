import type { SqlDatabase } from './types';

/**
 * Ordered, append-only schema migrations (spec §17.4). NEVER edit a migration
 * that has shipped — add a new one. The applied version is stored in SQLite's
 * `PRAGMA user_version`.
 */
export type Migration = { version: number; name: string; sql: string };

export const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial schema (spec §17.2)',
    sql: `
      CREATE TABLE monitored_apps (
        id TEXT PRIMARY KEY,
        package_name TEXT NOT NULL UNIQUE,
        app_name TEXT NOT NULL,
        category TEXT,
        icon_reference TEXT,
        is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE app_limits (
        id TEXT PRIMARY KEY,
        monitored_app_id TEXT NOT NULL UNIQUE REFERENCES monitored_apps(id) ON DELETE CASCADE,
        daily_budget_seconds INTEGER NOT NULL CHECK (daily_budget_seconds BETWEEN 60 AND 86400),
        warning_threshold_seconds INTEGER NOT NULL DEFAULT 0 CHECK (warning_threshold_seconds >= 0),
        enforcement_enabled INTEGER NOT NULL DEFAULT 1 CHECK (enforcement_enabled IN (0, 1)),
        is_paused INTEGER NOT NULL DEFAULT 0 CHECK (is_paused IN (0, 1)),
        commitment_mode TEXT CHECK (commitment_mode IN ('flexible', 'balanced', 'strict')),
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      -- Usage history must survive removing an app: apps with history are
      -- disabled, never deleted (RESTRICT guards this at the database level).
      CREATE TABLE usage_records (
        id TEXT PRIMARY KEY,
        monitored_app_id TEXT NOT NULL REFERENCES monitored_apps(id) ON DELETE RESTRICT,
        started_at INTEGER NOT NULL,
        ended_at INTEGER NOT NULL,
        duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
        local_date TEXT NOT NULL,
        source TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        CHECK (ended_at >= started_at),
        UNIQUE (monitored_app_id, started_at, source)
      );
      CREATE INDEX idx_usage_app_date ON usage_records (monitored_app_id, local_date);
      CREATE INDEX idx_usage_date ON usage_records (local_date);

      CREATE TABLE focus_sessions (
        id TEXT PRIMARY KEY,
        started_at INTEGER NOT NULL,
        ended_at INTEGER,
        planned_duration_seconds INTEGER NOT NULL CHECK (planned_duration_seconds > 0),
        completed_duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (completed_duration_seconds >= 0),
        status TEXT NOT NULL CHECK (status IN ('running', 'paused', 'completed', 'ended_early')),
        paused_at INTEGER,
        local_date TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX idx_focus_date ON focus_sessions (local_date);

      CREATE TABLE schedules (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        start_time TEXT NOT NULL CHECK (start_time GLOB '[0-2][0-9]:[0-5][0-9]'),
        end_time TEXT NOT NULL CHECK (end_time GLOB '[0-2][0-9]:[0-5][0-9]'),
        selected_weekdays INTEGER NOT NULL CHECK (selected_weekdays BETWEEN 0 AND 127),
        is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE schedule_apps (
        id TEXT PRIMARY KEY,
        schedule_id TEXT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
        monitored_app_id TEXT NOT NULL REFERENCES monitored_apps(id) ON DELETE CASCADE,
        UNIQUE (schedule_id, monitored_app_id)
      );

      CREATE TABLE emergency_access (
        id TEXT PRIMARY KEY,
        monitored_app_id TEXT NOT NULL REFERENCES monitored_apps(id) ON DELETE CASCADE,
        granted_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        extension_seconds INTEGER NOT NULL CHECK (extension_seconds > 0),
        reason TEXT,
        local_date TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        CHECK (expires_at > granted_at)
      );
      CREATE INDEX idx_emergency_app ON emergency_access (monitored_app_id, expires_at);

      CREATE TABLE daily_summaries (
        id TEXT PRIMARY KEY,
        local_date TEXT NOT NULL UNIQUE,
        total_monitored_usage_seconds INTEGER NOT NULL DEFAULT 0,
        total_focus_seconds INTEGER NOT NULL DEFAULT 0,
        completed_focus_sessions INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
    `,
  },
];

export const LATEST_SCHEMA_VERSION = migrations[migrations.length - 1]!.version;

export async function getSchemaVersion(db: SqlDatabase): Promise<number> {
  const row = await db.first<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

/**
 * Apply every pending migration, each in its own transaction. Safe to call on
 * every launch; a failed migration rolls back and leaves the version unchanged.
 */
export async function migrate(db: SqlDatabase, list: Migration[] = migrations): Promise<{ from: number; to: number }> {
  const from = await getSchemaVersion(db);
  const latest = list[list.length - 1]?.version ?? 0;
  if (from > latest) {
    throw new Error(`Database version ${from} is newer than this app supports. Please update AUGE.`);
  }
  for (const m of list) {
    if (m.version <= from) continue;
    await db.transaction(async (tx) => {
      await tx.exec(m.sql);
      await tx.exec(`PRAGMA user_version = ${m.version}`);
    });
  }
  return { from, to: await getSchemaVersion(db) };
}
