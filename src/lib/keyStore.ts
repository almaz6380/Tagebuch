// Where the data key of vault.ts lives.
//
// device mode: KEY_DEVICE holds the key (Keychain/Keystore on native, localStorage on web).
// pin mode:    KEY_PIN holds the key wrapped with the PIN; the key only exists in memory
//              after unlocking. Forgotten PIN = entries lost, the settings warn about it.
//
// ⚠ Order of writes when switching: always store the new form first, then remove the
// old one. A crash in between leaves both, never neither.
import { getItem, removeItem, setItem } from './kv';
import { fromBase64, newKey, toBase64, unwrapKey, wrapKey } from './vault';

const KEY_DEVICE = 'tagebuch.datakey';
const KEY_PIN = 'tagebuch.datakey.pin';

/** 'none': the key could not be stored (e.g. browser storage blocked) – entries stay plain. */
export type KeyMode = 'device' | 'pin' | 'none';

let current: Uint8Array | null = null;

/** The key in memory, null while a pin-mode journal is locked. Used by drafts. */
export function currentKey(): Uint8Array | null {
  return current;
}

/**
 * Called once at start. Device mode: returns the key (creates one on first start).
 * Pin mode: returns null, the key comes with `unlockWithPin`.
 */
export async function loadKey(): Promise<{ mode: KeyMode; key: Uint8Array | null }> {
  const [device, wrapped] = await Promise.all([getItem(KEY_DEVICE), getItem(KEY_PIN)]);
  if (device) {
    current = fromBase64(device);
    // A switch to device mode was interrupted after storing the key: finish it.
    if (wrapped) await removeItem(KEY_PIN);
    return { mode: 'device', key: current };
  }
  if (wrapped) return { mode: 'pin', key: null };
  const key = newKey();
  await setItem(KEY_DEVICE, toBase64(key));
  // Without a lasting key, encrypted entries would be unreadable after the next start.
  if ((await getItem(KEY_DEVICE)) !== toBase64(key)) return { mode: 'none', key: null };
  current = key;
  return { mode: 'device', key };
}

export async function unlockWithPin(pin: string): Promise<Uint8Array | null> {
  const wrapped = await getItem(KEY_PIN);
  if (!wrapped) return null;
  const key = await unwrapKey(wrapped, pin);
  if (key) current = key;
  return key;
}

/** device → pin. Needs the key in memory. */
export async function enablePinMode(pin: string): Promise<void> {
  if (!current) throw new Error('journal is locked');
  await setItem(KEY_PIN, await wrapKey(current, pin));
  await removeItem(KEY_DEVICE);
}

/** pin → device. Needs the key in memory. */
export async function disablePinMode(): Promise<void> {
  if (!current) throw new Error('journal is locked');
  await setItem(KEY_DEVICE, toBase64(current));
  await removeItem(KEY_PIN);
}

/** New PIN in pin mode. */
export async function rewrap(pin: string): Promise<void> {
  if (!current) throw new Error('journal is locked');
  await setItem(KEY_PIN, await wrapKey(current, pin));
}
