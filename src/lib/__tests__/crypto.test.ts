import { describe, expect, it } from "vitest";
import {
  decryptBackupWithPassword,
  decryptJSON,
  deriveKeysFromPassword,
  encryptBackupWithPassword,
  encryptJSON,
  fromBase64,
  generateSalt,
  verifyPasswordAndDeriveKey,
} from "@/lib/crypto/vault-crypto";

describe("PBKDF2 key derivation", () => {
  it("derives a deterministic verifier with a random per-account salt", async () => {
    const saltA = generateSalt();
    const saltB = generateSalt();

    expect(saltA).not.toBe(saltB);
    expect(fromBase64(saltA)).toHaveLength(16);
    expect(fromBase64(saltB)).toHaveLength(16);

    const first = await deriveKeysFromPassword("correct horse battery", saltA);
    const second = await deriveKeysFromPassword("correct horse battery", saltA);
    const differentSalt = await deriveKeysFromPassword(
      "correct horse battery",
      saltB
    );

    expect(first.passwordVerifier).toBe(second.passwordVerifier);
    expect(first.passwordVerifier).not.toBe(differentSalt.passwordVerifier);
  });

  it("rejects an incorrect password before producing an encryption key", async () => {
    const salt = generateSalt();
    const { passwordVerifier } = await deriveKeysFromPassword(
      "vault-password-123",
      salt
    );

    const wrongKey = await verifyPasswordAndDeriveKey(
      "wrong-password",
      salt,
      passwordVerifier
    );
    expect(wrongKey).toBeNull();

    const key = await verifyPasswordAndDeriveKey(
      "vault-password-123",
      salt,
      passwordVerifier
    );
    expect(key).not.toBeNull();
    expect(key?.extractable).toBe(false);
  });
});

describe("AES-GCM record encryption", () => {
  it("round-trips JSON and uses a fresh IV for every operation", async () => {
    const salt = generateSalt();
    const { encryptionKey } = await deriveKeysFromPassword(
      "record-password",
      salt
    );
    const data = {
      title: "Secret salary",
      amountPaise: 5_000_000,
      note: "Sensitive financial record",
    };

    const first = await encryptJSON(data, encryptionKey);
    const second = await encryptJSON(data, encryptionKey);

    expect(first.iv).not.toBe(second.iv);
    expect(first.ciphertext).not.toBe(second.ciphertext);
    expect(first.ciphertext).not.toContain("Secret salary");
    expect(first.ciphertext).not.toContain("5000000");
    expect(fromBase64(first.iv)).toHaveLength(12);

    await expect(decryptJSON(first, encryptionKey)).resolves.toEqual(data);
  });

  it("fails authentication when a different password-derived key is used", async () => {
    const saltA = generateSalt();
    const saltB = generateSalt();
    const { encryptionKey: keyA } = await deriveKeysFromPassword(
      "password-a",
      saltA
    );
    const { encryptionKey: keyB } = await deriveKeysFromPassword(
      "password-b",
      saltB
    );

    const payload = await encryptJSON({ balancePaise: 123_456 }, keyA);
    await expect(decryptJSON(payload, keyB)).rejects.toBeDefined();
  });

  it("encrypts and decrypts password-protected backups", async () => {
    const bundle = {
      wallet: { initialSavingsPaise: 250_000, currency: "INR" },
      transactions: [{ title: "Rent", amountPaise: 90_000 }],
    };

    const backup = await encryptBackupWithPassword(bundle, "backup-pass-123");
    expect(backup.payload.ciphertext).not.toContain("Rent");

    await expect(
      decryptBackupWithPassword(
        backup.payload,
        backup.salt,
        "backup-pass-123"
      )
    ).resolves.toEqual(bundle);

    await expect(
      decryptBackupWithPassword(backup.payload, backup.salt, "wrong-pass-123")
    ).rejects.toBeDefined();
  });
});
