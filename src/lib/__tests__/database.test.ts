import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptJSON } from "@/lib/crypto/vault-crypto";
import {
  authenticateLocalUser,
  createLocalUser,
  createOrUpdateWallet,
  deleteUserTransaction,
  getDecryptedTransactions,
  getDecryptedWallet,
  restoreUserBackupBundle,
  saveEncryptedTransaction,
  VaultDatabase,
} from "@/lib/database/vault-db";
import type { BackupPlaintextBundle } from "@/types/vault";

let dbCounter = 0;
let db: VaultDatabase;

beforeEach(() => {
  dbCounter += 1;
  db = new VaultDatabase(
    `vault-test-${Date.now()}-${dbCounter}-${Math.random()
      .toString(36)
      .slice(2, 8)}`
  );
});

afterEach(async () => {
  await db.delete();
});

async function createAccount(email: string, password: string) {
  return createLocalUser(
    {
      fullName: "Test User",
      email,
      password,
    },
    db
  );
}

describe("local accounts", () => {
  it("creates an account, normalizes email, and signs in only with the right password", async () => {
    const { user } = await createAccount("  PERSON@Example.com ", "correct-pass-123");

    expect(user.email).toBe("person@example.com");

    const authenticated = await authenticateLocalUser(
      { email: "PERSON@example.com", password: "correct-pass-123" },
      db
    );
    expect(authenticated.user.id).toBe(user.id);
    expect(authenticated.encryptionKey.extractable).toBe(false);

    await expect(
      authenticateLocalUser(
        { email: "person@example.com", password: "wrong-pass-123" },
        db
      )
    ).rejects.toThrow(/invalid email or password/i);

    await expect(
      authenticateLocalUser(
        { email: "missing@example.com", password: "correct-pass-123" },
        db
      )
    ).rejects.toThrow(/invalid email or password/i);

    await expect(
      createLocalUser(
        {
          fullName: "Duplicate User",
          email: "Person@Example.com",
          password: "another-pass-123",
        },
        db
      )
    ).rejects.toThrow(/already exists/i);
  });
});

describe("encrypted financial storage", () => {
  it("keeps wallet and transaction values out of plaintext IndexedDB rows", async () => {
    const account = await createAccount("encrypted@example.com", "pass-123456");

    const wallet = await createOrUpdateWallet(
      {
        userId: account.user.id,
        initialSavingsPaise: 123_456,
        currency: "INR",
      },
      account.encryptionKey,
      db
    );

    const transaction = await saveEncryptedTransaction(
      {
        userId: account.user.id,
        data: {
          type: "expense",
          title: "Private dinner",
          amountPaise: 45_600,
          category: "Food",
          date: "2026-01-12",
          note: "Confidential note",
        },
      },
      account.encryptionKey,
      db
    );

    const rawWallet = await db.wallets.get(wallet.id);
    const rawTransaction = await db.transactions.get(transaction.id);

    expect(rawWallet?.encryptedData.ciphertext).not.toContain("123456");
    expect(rawTransaction?.encryptedData.ciphertext).not.toContain(
      "Private dinner"
    );
    expect(rawTransaction?.encryptedData.ciphertext).not.toContain(
      "Confidential note"
    );
    expect(rawTransaction?.userId).toBe(account.user.id);

    await expect(
      getDecryptedWallet(account.user.id, account.encryptionKey, db)
    ).resolves.toMatchObject({ initialSavingsPaise: 123_456 });

    const decryptedTransactions = await getDecryptedTransactions(
      account.user.id,
      account.encryptionKey,
      db
    );
    expect(decryptedTransactions).toHaveLength(1);
    expect(decryptedTransactions[0].title).toBe("Private dinner");
  });

  it("isolates records by userId and blocks cross-account deletes/decryption", async () => {
    const alice = await createAccount("alice@example.com", "alice-pass-123");
    const bob = await createAccount("bob@example.com", "bob-pass-123");

    await createOrUpdateWallet(
      {
        userId: alice.user.id,
        initialSavingsPaise: 500_000,
        currency: "INR",
      },
      alice.encryptionKey,
      db
    );

    const aliceTransaction = await saveEncryptedTransaction(
      {
        userId: alice.user.id,
        data: {
          type: "expense",
          title: "Alice private purchase",
          amountPaise: 20_000,
          category: "Shopping",
          date: "2026-02-01",
        },
      },
      alice.encryptionKey,
      db
    );

    await createOrUpdateWallet(
      {
        userId: bob.user.id,
        initialSavingsPaise: 90_000,
        currency: "INR",
      },
      bob.encryptionKey,
      db
    );

    expect(
      await getDecryptedWallet(bob.user.id, bob.encryptionKey, db)
    ).toMatchObject({ initialSavingsPaise: 90_000 });
    expect(
      await getDecryptedTransactions(bob.user.id, bob.encryptionKey, db)
    ).toEqual([]);
    expect(
      await getDecryptedTransactions(alice.user.id, alice.encryptionKey, db)
    ).toHaveLength(1);

    await expect(
      deleteUserTransaction(bob.user.id, aliceTransaction.id, db)
    ).rejects.toThrow(/not found/i);

    const rawAliceWallet = await db.wallets
      .where("userId")
      .equals(alice.user.id)
      .first();
    expect(rawAliceWallet).toBeDefined();
    await expect(
      decryptJSON(rawAliceWallet!.encryptedData, bob.encryptionKey)
    ).rejects.toBeDefined();

    expect(
      await db.transactions.where("userId").equals(alice.user.id).count()
    ).toBe(1);
    expect(
      await db.transactions.where("userId").equals(bob.user.id).count()
    ).toBe(0);
  });

  it("persists encrypted data across database reopens", async () => {
    const account = await createAccount("persist@example.com", "persist-1234");

    await createOrUpdateWallet(
      {
        userId: account.user.id,
        initialSavingsPaise: 777_700,
        currency: "INR",
      },
      account.encryptionKey,
      db
    );

    await saveEncryptedTransaction(
      {
        userId: account.user.id,
        data: {
          type: "income",
          title: "Persisted income",
          amountPaise: 99_900,
          category: "Income",
          date: "2026-03-01",
        },
      },
      account.encryptionKey,
      db
    );

    const databaseName = db.name;
    db.close();
    db = new VaultDatabase(databaseName);

    const wallet = await getDecryptedWallet(
      account.user.id,
      account.encryptionKey,
      db
    );
    const transactions = await getDecryptedTransactions(
      account.user.id,
      account.encryptionKey,
      db
    );

    expect(wallet?.initialSavingsPaise).toBe(777_700);
    expect(transactions).toHaveLength(1);
    expect(transactions[0].title).toBe("Persisted income");
  });
});

describe("encrypted backup restore", () => {
  it("replaces only the current account and remaps imported transaction IDs", async () => {
    const alice = await createAccount("alice-backup@example.com", "alice-pass-1");
    const bob = await createAccount("bob-backup@example.com", "bob-pass-123");

    await createOrUpdateWallet(
      {
        userId: alice.user.id,
        initialSavingsPaise: 100_000,
        currency: "INR",
      },
      alice.encryptionKey,
      db
    );
    const aliceTransaction = await saveEncryptedTransaction(
      {
        userId: alice.user.id,
        data: {
          type: "expense",
          title: "Alice original expense",
          amountPaise: 10_000,
          category: "Bills",
          date: "2026-01-15",
        },
      },
      alice.encryptionKey,
      db
    );

    await createOrUpdateWallet(
      {
        userId: bob.user.id,
        initialSavingsPaise: 200_000,
        currency: "INR",
      },
      bob.encryptionKey,
      db
    );
    await saveEncryptedTransaction(
      {
        userId: bob.user.id,
        data: {
          type: "expense",
          title: "Bob old expense",
          amountPaise: 5_000,
          category: "Transport",
          date: "2026-01-20",
        },
      },
      bob.encryptionKey,
      db
    );

    const bundle: BackupPlaintextBundle = {
      wallet: {
        initialSavingsPaise: 555_000,
        currency: "INR",
        savingsGoalPaise: 7_500_000,
        themeAccent: "cyan",
        hideBalance: false,
        hiddenCategories: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      transactions: [
        {
          id: aliceTransaction.id,
          type: "income",
          title: "Imported salary",
          amountPaise: 250_000,
          category: "Income",
          date: "2026-02-01",
          createdAt: "2026-02-01T09:00:00.000Z",
        },
        {
          id: "tx-imported-unique",
          type: "expense",
          title: "Imported rent",
          amountPaise: 75_000,
          category: "Bills",
          date: "2026-02-02",
          createdAt: "2026-02-02T09:00:00.000Z",
        },
      ],
    };

    const restored = await restoreUserBackupBundle(
      bob.user.id,
      bundle,
      bob.encryptionKey,
      db
    );

    expect(restored.wallet.initialSavingsPaise).toBe(555_000);
    expect(restored.transactions).toHaveLength(2);
    expect(restored.transactions.map((tx) => tx.id)).not.toContain(
      aliceTransaction.id
    );
    expect(restored.transactions.map((tx) => tx.id)).not.toContain(
      "tx-imported-unique"
    );

    const bobTransactions = await getDecryptedTransactions(
      bob.user.id,
      bob.encryptionKey,
      db
    );
    expect(bobTransactions).toHaveLength(2);
    expect(bobTransactions.map((tx) => tx.title).sort()).toEqual([
      "Imported rent",
      "Imported salary",
    ]);
    expect(
      bobTransactions.some((tx) => tx.title === "Bob old expense")
    ).toBe(false);

    // Alice's account remains untouched, including her original transaction ID.
    const aliceTransactions = await getDecryptedTransactions(
      alice.user.id,
      alice.encryptionKey,
      db
    );
    expect(aliceTransactions).toHaveLength(1);
    expect(aliceTransactions[0].id).toBe(aliceTransaction.id);
    expect(aliceTransactions[0].title).toBe("Alice original expense");
    expect(
      await getDecryptedWallet(alice.user.id, alice.encryptionKey, db)
    ).toMatchObject({ initialSavingsPaise: 100_000 });
  });
});
