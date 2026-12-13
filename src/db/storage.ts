import * as SQLite from 'expo-sqlite';

import { decryptJSON, encryptJSON } from '@/lib/vault';
import { encryptedFields, secretOf, withSecret, type Secret } from './secret';
import type { Entry } from './types';

type Row = {
  id: string;
  date: string;
  title: string;
  body: string;
  mood: number | null;
  tags: string;
  photos: string;
  audio: string;
  sealed_until: string | null;
  deleted_at: number | null;
  created_at: number;
  updated_at: number;
  /** Encrypted title, body, tags, mood, photos, audio, sealed_until (lib/vault). Null = old plain row. */
  enc: string | null;
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function db() {
  dbPromise ??= SQLite.openDatabaseAsync('tagebuch.db').then(async (database) => {
    await database.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        mood INTEGER,
        tags TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS entries_date ON entries(date);
    `);
    // Columns added after the first release.
    const columns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(entries)');
    const has = (name: string) => columns.some((c) => c.name === name);
    if (!has('photos')) await database.execAsync(`ALTER TABLE entries ADD COLUMN photos TEXT NOT NULL DEFAULT '[]'`);
    if (!has('deleted_at')) await database.execAsync('ALTER TABLE entries ADD COLUMN deleted_at INTEGER');
    if (!has('audio')) await database.execAsync(`ALTER TABLE entries ADD COLUMN audio TEXT NOT NULL DEFAULT '[]'`);
    if (!has('sealed_until')) await database.execAsync('ALTER TABLE entries ADD COLUMN sealed_until TEXT');
    if (!has('enc')) await database.execAsync('ALTER TABLE entries ADD COLUMN enc TEXT');
    return database;
  });
  return dbPromise;
}

function plainEntry(r: Row): Entry {
  return {
    id: r.id,
    date: r.date,
    title: r.title,
    body: r.body,
    mood: r.mood,
    tags: JSON.parse(r.tags) as string[],
    photos: JSON.parse(r.photos) as string[],
    audio: JSON.parse(r.audio) as Entry['audio'],
    sealedUntil: r.sealed_until,
    deletedAt: r.deleted_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * Loads all entries. With a key, old plain rows are encrypted on the way.
 * Rows that can't be decrypted (key lost) are left untouched in the database and skipped.
 */
export async function loadAll(key: Uint8Array | null): Promise<Entry[]> {
  const rows = await (await db()).getAllAsync<Row>('SELECT * FROM entries');
  const out: Entry[] = [];
  for (const r of rows) {
    if (r.enc == null) {
      const e = plainEntry(r);
      out.push(e);
      if (key) await put(e, key);
      continue;
    }
    if (!key) continue;
    try {
      out.push(withSecret(plainEntry(r), decryptJSON<Secret>(key, r.enc)));
    } catch {
      console.warn('Entry could not be decrypted', r.id);
    }
  }
  return out;
}

export async function put(e: Entry, key: Uint8Array | null): Promise<void> {
  const stored = key ? { ...e, ...encryptedFields } : e;
  await (await db()).runAsync(
    `INSERT OR REPLACE INTO entries (id, date, title, body, mood, tags, photos, audio, sealed_until, deleted_at, created_at, updated_at, enc)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    e.id,
    e.date,
    stored.title,
    stored.body,
    stored.mood,
    JSON.stringify(stored.tags),
    JSON.stringify(stored.photos),
    JSON.stringify(stored.audio),
    stored.sealedUntil,
    e.deletedAt,
    e.createdAt,
    e.updatedAt,
    key ? encryptJSON(key, secretOf(e)) : null,
  );
}

export async function remove(id: string): Promise<void> {
  await (await db()).runAsync('DELETE FROM entries WHERE id = ?', id);
}
