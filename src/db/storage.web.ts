// IndexedDB on web: expo-sqlite's web build needs COOP/COEP headers, which
// plain static hosts (GitHub Pages, Netlify defaults) don't send.
import { decryptJSON, encryptJSON } from '@/lib/vault';
import { ENTRIES, run } from './idb';
import { secretOf, withSecret, type Secret } from './secret';
import { normalizeEntry, type Entry } from './types';

/** Stored form of an encrypted entry: day and timestamps plain, the rest in `enc`. */
type Sealed = Pick<Entry, 'id' | 'date' | 'deletedAt' | 'createdAt' | 'updatedAt'> & { enc: string };

function isSealedRecord(r: unknown): r is Sealed {
  return typeof (r as Sealed).enc === 'string';
}

export async function loadAll(key: Uint8Array | null): Promise<Entry[]> {
  if (typeof indexedDB === 'undefined') return []; // static rendering on the server
  const records = await run<unknown[]>(ENTRIES, 'readonly', (s) => s.getAll());
  const out: Entry[] = [];
  for (const r of records) {
    if (!isSealedRecord(r)) {
      const e = normalizeEntry(r as Entry);
      out.push(e);
      if (key) await put(e, key); // encrypt old plain entries on the way
      continue;
    }
    if (!key) continue;
    try {
      const base = normalizeEntry({ ...r, title: '', body: '', mood: null, tags: [] });
      out.push(withSecret(base, decryptJSON<Secret>(key, r.enc)));
    } catch {
      console.warn('Entry could not be decrypted', r.id);
    }
  }
  return out;
}

export async function put(e: Entry, key: Uint8Array | null): Promise<void> {
  const record: Entry | Sealed = key
    ? { id: e.id, date: e.date, deletedAt: e.deletedAt, createdAt: e.createdAt, updatedAt: e.updatedAt, enc: encryptJSON(key, secretOf(e)) }
    : e;
  await run(ENTRIES, 'readwrite', (s) => s.put(record));
}

export async function remove(id: string): Promise<void> {
  await run(ENTRIES, 'readwrite', (s) => s.delete(id));
}
