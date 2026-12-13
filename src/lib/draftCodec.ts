import type { DraftData } from './draftTypes';
import { currentKey } from './keyStore';
import { decryptJSON, encryptJSON, isEncrypted } from './vault';

/** Drafts are encrypted like entries once the data key is known. */
export function encodeDraft(draft: DraftData): string {
  const key = currentKey();
  return key ? encryptJSON(key, draft) : JSON.stringify(draft);
}

/** Null if it can't be read (e.g. encrypted with a key that is gone). */
export function decodeDraft(raw: string): DraftData | null {
  try {
    if (!isEncrypted(raw)) return JSON.parse(raw) as DraftData;
    const key = currentKey();
    return key ? decryptJSON<DraftData>(key, raw) : null;
  } catch {
    return null;
  }
}
