import type { Entry } from './types';

/** The parts of an entry that are stored encrypted (lib/vault). Day and timestamps stay plain. */
export type Secret = Pick<Entry, 'title' | 'body' | 'mood' | 'tags' | 'photos' | 'audio' | 'sealedUntil'>;

/** What the plain columns hold for an encrypted entry. */
export const encryptedFields: Secret = {
  title: '',
  body: '',
  mood: null,
  tags: [],
  photos: [],
  audio: [],
  sealedUntil: null,
};

/** The parts of an entry that get encrypted. */
export function secretOf(e: Entry): Secret {
  return {
    title: e.title,
    body: e.body,
    mood: e.mood,
    tags: e.tags,
    photos: e.photos,
    audio: e.audio,
    sealedUntil: e.sealedUntil,
  };
}

/** Puts the decrypted parts back into an entry. */
export function withSecret(e: Entry, s: Partial<Secret>): Entry {
  return {
    ...e,
    title: s.title ?? '',
    body: s.body ?? '',
    mood: s.mood ?? null,
    tags: s.tags ?? [],
    photos: s.photos ?? [],
    audio: s.audio ?? [],
    sealedUntil: s.sealedUntil ?? null,
  };
}
