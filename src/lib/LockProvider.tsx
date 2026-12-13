import * as Crypto from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { authenticate, biometricKind, type BiometricKind } from './biometrics';
import { getItem, removeItem, setItem } from './kv';
import * as keys from './keyStore';

const PIN_KEY = 'tagebuch.pin';
const BIOMETRIC_KEY = 'tagebuch.biometric';
/**
 * Stored instead of the PIN hash in secure mode: a fast hash of a 4-digit PIN could be
 * tried out in a moment and would make the slow key derivation of vault.ts pointless.
 */
const SECURE_MARKER = 'secure';

// The PIN locks the app UI. The entries are encrypted with a data key (keyStore.ts):
// normally kept on the device, in "secure mode" wrapped with this PIN.
async function hashPin(pin: string, salt: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

async function pinRecord(pin: string) {
  const salt = randomSalt();
  return `${salt}:${await hashPin(pin, salt)}`;
}

async function pinMatches(stored: string, pin: string) {
  if (stored === SECURE_MARKER) return false;
  const [salt, hash] = stored.split(':');
  return (await hashPin(pin, salt)) === hash;
}

function randomSalt() {
  return Array.from(Crypto.getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
}

type LockContextValue = {
  ready: boolean;
  hasPin: boolean;
  locked: boolean;
  unlock: (pin: string) => Promise<boolean>;
  setPin: (pin: string) => Promise<void>;
  clearPin: () => Promise<void>;
  /** Face ID, fingerprint … or null if the device has no biometrics set up. */
  biometricName: BiometricKind | null;
  biometricEnabled: boolean;
  setBiometricEnabled: (on: boolean) => Promise<void>;
  unlockWithBiometrics: () => Promise<boolean>;
  /** True once entries can be loaded: key known, or pin-mode journal unlocked. */
  keyReady: boolean;
  /** Entries are stored encrypted (false only if the browser can't keep the key). */
  encrypted: boolean;
  /** Secure mode: the key is wrapped with the PIN. Forgotten PIN = entries lost. */
  secureMode: boolean;
  /** Turning it on needs the current PIN; false if it was wrong. */
  setSecureMode: (on: boolean, pin?: string) => Promise<boolean>;
};

const LockContext = createContext<LockContextValue | null>(null);

export function LockProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [biometricName, setBiometricName] = useState<BiometricKind | null>(null);
  const [biometricOn, setBiometricOn] = useState(false);
  const [keyMode, setKeyMode] = useState<keys.KeyMode>('device');
  const [keyReady, setKeyReady] = useState(false);

  useEffect(() => {
    Promise.all([
      getItem(PIN_KEY),
      getItem(BIOMETRIC_KEY),
      biometricKind().catch(() => null),
      keys.loadKey().catch((err) => {
        console.error('Could not load the data key', err);
        return { mode: 'none' as const, key: null };
      }),
    ]).then(([value, bio, name, loaded]) => {
      setStored(value);
      // Pin mode always starts locked, even if the PIN hash were missing.
      setLocked(!!value || loaded.mode === 'pin');
      setBiometricOn(bio === '1');
      setBiometricName(name);
      setKeyMode(loaded.mode);
      setKeyReady(loaded.mode !== 'pin');
      setReady(true);
    });
  }, []);

  // Re-lock when the app goes to the background (native only; on web this
  // would fire on every tab switch).
  useEffect(() => {
    if (Platform.OS === 'web' || !stored) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') setLocked(true);
    });
    return () => sub.remove();
  }, [stored]);

  const unlock = useCallback(
    async (pin: string) => {
      if (keyMode === 'pin') {
        // The wrapped key is the real check: a wrong PIN can't open it.
        if (!(await keys.unlockWithPin(pin))) return false;
        setKeyReady(true);
        setLocked(false);
        return true;
      }
      if (!stored) return true;
      const ok = await pinMatches(stored, pin);
      if (ok) setLocked(false);
      return ok;
    },
    [stored, keyMode],
  );

  const setPin = useCallback(
    async (pin: string) => {
      if (keyMode === 'pin') {
        await keys.rewrap(pin);
        await setItem(PIN_KEY, SECURE_MARKER);
        setStored(SECURE_MARKER);
        return;
      }
      const value = await pinRecord(pin);
      await setItem(PIN_KEY, value);
      setStored(value);
    },
    [keyMode],
  );

  const clearPin = useCallback(async () => {
    // Without a PIN there is nothing to wrap the key with: keep it on the device again.
    if (keyMode === 'pin') {
      await keys.disablePinMode();
      setKeyMode('device');
    }
    await removeItem(PIN_KEY);
    await removeItem(BIOMETRIC_KEY);
    setStored(null);
    setBiometricOn(false);
    setLocked(false);
  }, [keyMode]);

  const setSecureMode = useCallback(
    async (on: boolean, pin?: string) => {
      if (on) {
        if (!stored || !pin || !(await pinMatches(stored, pin))) return false;
        await keys.enablePinMode(pin);
        await setItem(PIN_KEY, SECURE_MARKER);
        setStored(SECURE_MARKER);
        // Biometrics can't open the wrapped key, so it is switched off.
        await removeItem(BIOMETRIC_KEY);
        setBiometricOn(false);
        setKeyMode('pin');
      } else {
        // The PIN is needed again for the normal PIN hash.
        if (!pin || !(await keys.unlockWithPin(pin))) return false;
        const value = await pinRecord(pin);
        await keys.disablePinMode();
        await setItem(PIN_KEY, value);
        setStored(value);
        setKeyMode('device');
      }
      return true;
    },
    [stored],
  );

  const setBiometricEnabled = useCallback(async (on: boolean) => {
    // Confirm with a scan before turning it on, so it's known to work.
    if (on && !(await authenticate())) return;
    if (on) await setItem(BIOMETRIC_KEY, '1');
    else await removeItem(BIOMETRIC_KEY);
    setBiometricOn(on);
  }, []);

  const biometricEnabled = biometricOn && !!biometricName && !!stored && keyMode !== 'pin';

  const unlockWithBiometrics = useCallback(async () => {
    if (!biometricEnabled) return false;
    const ok = await authenticate();
    if (ok) setLocked(false);
    return ok;
  }, [biometricEnabled]);

  const value = useMemo(
    () => ({
      ready,
      hasPin: !!stored,
      locked,
      unlock,
      setPin,
      clearPin,
      biometricName,
      biometricEnabled,
      setBiometricEnabled,
      unlockWithBiometrics,
      keyReady,
      encrypted: keyMode !== 'none',
      secureMode: keyMode === 'pin',
      setSecureMode,
    }),
    [ready, stored, locked, unlock, setPin, clearPin, biometricName, biometricEnabled, setBiometricEnabled, unlockWithBiometrics, keyReady, keyMode, setSecureMode],
  );

  return <LockContext.Provider value={value}>{children}</LockContext.Provider>;
}

export function useLock() {
  const ctx = useContext(LockContext);
  if (!ctx) throw new Error('useLock must be used inside LockProvider');
  return ctx;
}
