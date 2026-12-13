// Encryption of entry contents at rest (AES-256-GCM, @noble/ciphers – pure JS,
// so it runs the same on Hermes, in the browser and in tests).
//
// One random data key encrypts every entry. Where that key lives decides the mode
// (see keyStore.ts): in the device's secure storage ("device") or wrapped with a
// key derived from the PIN ("pin").
import { gcm } from '@noble/ciphers/aes';
import { pbkdf2Async } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha2';
import * as Crypto from 'expo-crypto';

const PREFIX = 'v1:';
/** Stored with each wrapped key, so it can be raised later without breaking old ones. */
export const PIN_ITERATIONS = 100_000;

export function randomBytes(n: number): Uint8Array {
  return Crypto.getRandomBytes(n);
}

export function newKey(): Uint8Array {
  return randomBytes(32);
}

// ---------------------------------------------------------------- base64 / utf-8
// Own helpers: Hermes has no Buffer and, depending on the version, no TextDecoder.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = new Map([...ALPHABET].map((c, i) => [c, i]));

export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63];
    out += i + 1 < bytes.length ? ALPHABET[(n >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? ALPHABET[n & 63] : '=';
  }
  return out;
}

export function fromBase64(text: string): Uint8Array {
  const clean = text.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let j = 0;
  for (const ch of clean) {
    const v = LOOKUP.get(ch);
    if (v === undefined) throw new Error('invalid base64');
    value = (value << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[j++] = (value >> bits) & 255;
    }
  }
  return out.subarray(0, j);
}

export function utf8Encode(text: string): Uint8Array {
  const out: number[] = [];
  for (const ch of text) {
    let c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else {
      c = Math.min(c, 0x10ffff);
      out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
  }
  return Uint8Array.from(out);
}

export function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++];
    let c: number;
    if (b < 0x80) c = b;
    else if (b < 0xe0) c = ((b & 31) << 6) | (bytes[i++] & 63);
    else if (b < 0xf0) c = ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    else c = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    out += String.fromCodePoint(c);
  }
  return out;
}

// ---------------------------------------------------------------- encrypt / decrypt
export function isEncrypted(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

function seal(key: Uint8Array, plain: Uint8Array): string {
  const nonce = randomBytes(12);
  const sealed = gcm(key, nonce).encrypt(plain);
  const all = new Uint8Array(nonce.length + sealed.length);
  all.set(nonce);
  all.set(sealed, nonce.length);
  return PREFIX + toBase64(all);
}

/** Throws if the key is wrong or the text was changed. */
function open(key: Uint8Array, text: string): Uint8Array {
  if (!isEncrypted(text)) throw new Error('not encrypted');
  const all = fromBase64(text.slice(PREFIX.length));
  return gcm(key, all.subarray(0, 12)).decrypt(all.subarray(12));
}

export function encryptJSON(key: Uint8Array, value: unknown): string {
  return seal(key, utf8Encode(JSON.stringify(value)));
}

export function decryptJSON<T>(key: Uint8Array, text: string): T {
  return JSON.parse(utf8Decode(open(key, text))) as T;
}

// ---------------------------------------------------------------- PIN wrapping
type Wrapped = { s: string; i: number; c: string };

async function pinKey(pin: string, salt: Uint8Array, iterations: number) {
  return pbkdf2Async(sha256, utf8Encode(pin), salt, { c: iterations, dkLen: 32 });
}

export async function wrapKey(dataKey: Uint8Array, pin: string): Promise<string> {
  const salt = randomBytes(16);
  const kek = await pinKey(pin, salt, PIN_ITERATIONS);
  const wrapped: Wrapped = { s: toBase64(salt), i: PIN_ITERATIONS, c: seal(kek, dataKey) };
  return JSON.stringify(wrapped);
}

/** Null if the PIN is wrong. */
export async function unwrapKey(stored: string, pin: string): Promise<Uint8Array | null> {
  try {
    const w = JSON.parse(stored) as Wrapped;
    const kek = await pinKey(pin, fromBase64(w.s), w.i);
    return open(kek, w.c);
  } catch {
    return null;
  }
}
