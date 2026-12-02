import type { EncryptedPayload } from "@/types/vault";

const PBKDF2_ITERATIONS = 250_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

function getWebCrypto(): Crypto {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.subtle) {
    return globalThis.crypto;
  }
  throw new Error("Web Crypto API is unavailable in this environment.");
}

export function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function generateSalt(byteLength: number = SALT_BYTES): string {
  const cryptoApi = getWebCrypto();
  const salt = new Uint8Array(byteLength);
  cryptoApi.getRandomValues(salt);
  return toBase64(salt);
}

export function generateRandomIV(): Uint8Array {
  const cryptoApi = getWebCrypto();
  const iv = new Uint8Array(IV_BYTES);
  cryptoApi.getRandomValues(iv);
  return iv;
}

export interface DerivedKeyBundle {
  encryptionKey: CryptoKey;
  passwordVerifier: string;
}

/**
 * Derives 512 bits via PBKDF2-SHA256:
 * - First 256 bits -> non-extractable AES-GCM-256 CryptoKey (held in memory only)
 * - Second 256 bits -> passwordVerifier stored in IndexedDB for login checks
 */
export async function deriveKeysFromPassword(
  password: string,
  saltB64: string
): Promise<DerivedKeyBundle> {
  const cryptoApi = getWebCrypto();
  const encoder = new TextEncoder();
  const passwordBytes = encoder.encode(password);
  const saltBytes = fromBase64(saltB64);

  const baseKey = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(passwordBytes),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(saltBytes),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    512
  );

  const fullBytes = new Uint8Array(derivedBits);
  const aesKeyBytes = fullBytes.slice(0, 32);
  const verifierBytes = fullBytes.slice(32, 64);

  const encryptionKey = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(aesKeyBytes),
    { name: "AES-GCM", length: 256 },
    false, // Non-extractable in memory
    ["encrypt", "decrypt"]
  );

  // Best-effort zeroing of temporary key bytes
  aesKeyBytes.fill(0);
  fullBytes.fill(0);

  return {
    encryptionKey,
    passwordVerifier: toBase64(verifierBytes),
  };
}

export async function verifyPasswordAndDeriveKey(
  password: string,
  saltB64: string,
  storedVerifierB64: string
): Promise<CryptoKey | null> {
  const { encryptionKey, passwordVerifier } = await deriveKeysFromPassword(
    password,
    saltB64
  );

  const derivedBytes = fromBase64(passwordVerifier);
  const storedBytes = fromBase64(storedVerifierB64);

  if (!constantTimeEqual(derivedBytes, storedBytes)) {
    return null;
  }

  return encryptionKey;
}

export async function encryptJSON<T>(
  data: T,
  key: CryptoKey
): Promise<EncryptedPayload> {
  const cryptoApi = getWebCrypto();
  const iv = generateRandomIV();
  const plaintext = new TextEncoder().encode(JSON.stringify(data));

  const ciphertextBuffer = await cryptoApi.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: toArrayBuffer(iv),
    },
    key,
    toArrayBuffer(plaintext)
  );

  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertextBuffer)),
  };
}

export async function decryptJSON<T>(
  payload: EncryptedPayload,
  key: CryptoKey
): Promise<T> {
  const cryptoApi = getWebCrypto();
  const iv = fromBase64(payload.iv);
  const ciphertext = fromBase64(payload.ciphertext);

  const plaintextBuffer = await cryptoApi.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: toArrayBuffer(iv),
    },
    key,
    toArrayBuffer(ciphertext)
  );

  const json = new TextDecoder().decode(plaintextBuffer);
  return JSON.parse(json) as T;
}

export async function encryptBackupWithPassword<T>(
  data: T,
  password: string
): Promise<{ salt: string; payload: EncryptedPayload }> {
  const salt = generateSalt();
  const { encryptionKey } = await deriveKeysFromPassword(password, salt);
  const payload = await encryptJSON(data, encryptionKey);
  return { salt, payload };
}

export async function decryptBackupWithPassword<T>(
  payload: EncryptedPayload,
  salt: string,
  password: string
): Promise<T> {
  const { encryptionKey } = await deriveKeysFromPassword(password, salt);
  return decryptJSON<T>(payload, encryptionKey);
}
