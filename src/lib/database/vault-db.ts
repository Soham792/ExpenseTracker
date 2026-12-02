import Dexie, { type EntityTable } from "dexie";
import {
  decryptJSON,
  encryptJSON,
  generateSalt,
  deriveKeysFromPassword,
  verifyPasswordAndDeriveKey,
} from "@/lib/crypto/vault-crypto";
import type {
  AuthUser,
  BackupPlaintextBundle,
  ExpenseCategory,
  SupportedCurrency,
  ThemeAccent,
  Transaction,
  TransactionRecord,
  TransactionSensitiveData,
  UserRecord,
  Wallet,
  WalletRecord,
  WalletSensitiveData,
} from "@/types/vault";

export const DEFAULT_SAVINGS_GOAL_PAISE = 75_000 * 100;

export class VaultDatabase extends Dexie {
  users!: EntityTable<UserRecord, "id">;
  wallets!: EntityTable<WalletRecord, "id">;
  transactions!: EntityTable<TransactionRecord, "id">;

  constructor(dbName: string = "vault_personal_finance_db") {
    super(dbName);
    this.version(1).stores({
      users: "id, &email, createdAt",
      wallets: "id, &userId, updatedAt",
      transactions: "id, userId, [userId+createdAt], createdAt",
    });
  }
}

export const vaultDb = new VaultDatabase();

function createId(prefix: string): string {
  if (
    typeof globalThis !== "undefined" &&
    typeof globalThis.crypto?.randomUUID === "function"
  ) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function createLocalUser(
  params: {
    fullName: string;
    email: string;
    password: string;
  },
  db: VaultDatabase = vaultDb
): Promise<{ user: AuthUser; encryptionKey: CryptoKey }> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = await db.users.where("email").equals(normalizedEmail).first();
  if (existing) {
    throw new Error("An account with this email already exists on this device.");
  }

  const salt = generateSalt();
  const { encryptionKey, passwordVerifier } = await deriveKeysFromPassword(
    params.password,
    salt
  );

  const nowIso = new Date().toISOString();
  const record: UserRecord = {
    id: createId("usr"),
    fullName: params.fullName.trim(),
    email: normalizedEmail,
    salt,
    passwordVerifier,
    createdAt: nowIso,
  };

  try {
    await db.users.add(record);
  } catch (error) {
    // Dexie throws ConstraintError if another tab created the same email
    // between our existence check and the insert.
    if (
      error instanceof Error &&
      (error.name === "ConstraintError" ||
        /constraint/i.test(error.message))
    ) {
      throw new Error(
        "An account with this email already exists on this device."
      );
    }
    throw error;
  }

  return {
    user: {
      id: record.id,
      fullName: record.fullName,
      email: record.email,
      createdAt: record.createdAt,
    },
    encryptionKey,
  };
}

export async function authenticateLocalUser(
  params: { email: string; password: string },
  db: VaultDatabase = vaultDb
): Promise<{ user: AuthUser; encryptionKey: CryptoKey }> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const userRecord = await db.users
    .where("email")
    .equals(normalizedEmail)
    .first();

  if (!userRecord) {
    throw new Error("Invalid email or password.");
  }

  const encryptionKey = await verifyPasswordAndDeriveKey(
    params.password,
    userRecord.salt,
    userRecord.passwordVerifier
  );

  if (!encryptionKey) {
    throw new Error("Invalid email or password.");
  }

  return {
    user: {
      id: userRecord.id,
      fullName: userRecord.fullName,
      email: userRecord.email,
      createdAt: userRecord.createdAt,
    },
    encryptionKey,
  };
}

export async function getUserById(
  userId: string,
  db: VaultDatabase = vaultDb
): Promise<AuthUser | null> {
  const record = await db.users.get(userId);
  if (!record) return null;
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    createdAt: record.createdAt,
  };
}

export async function createOrUpdateWallet(
  params: {
    userId: string;
    initialSavingsPaise: number;
    currency: SupportedCurrency;
    savingsGoalPaise?: number;
    themeAccent?: ThemeAccent;
    hideBalance?: boolean;
    hiddenCategories?: ExpenseCategory[];
  },
  encryptionKey: CryptoKey,
  db: VaultDatabase = vaultDb
): Promise<Wallet> {
  const existing = await db.wallets
    .where("userId")
    .equals(params.userId)
    .first();

  const nowIso = new Date().toISOString();
  const sensitive: WalletSensitiveData = {
    initialSavingsPaise: Math.max(0, Math.round(params.initialSavingsPaise)),
    currency: params.currency,
    savingsGoalPaise:
      params.savingsGoalPaise ?? DEFAULT_SAVINGS_GOAL_PAISE,
    themeAccent: params.themeAccent ?? "violet",
    hideBalance: params.hideBalance ?? false,
    hiddenCategories: params.hiddenCategories ?? [],
  };

  const encryptedData = await encryptJSON(sensitive, encryptionKey);

  const record: WalletRecord = {
    id: existing?.id ?? createId("wal"),
    userId: params.userId,
    currency: params.currency,
    encryptedData,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };

  await db.wallets.put(record);

  return {
    id: record.id,
    userId: record.userId,
    initialSavingsPaise: sensitive.initialSavingsPaise,
    initialSavings: sensitive.initialSavingsPaise / 100,
    currency: sensitive.currency,
    savingsGoalPaise: sensitive.savingsGoalPaise,
    savingsGoal: sensitive.savingsGoalPaise / 100,
    themeAccent: sensitive.themeAccent,
    hideBalance: sensitive.hideBalance,
    hiddenCategories: sensitive.hiddenCategories,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function getDecryptedWallet(
  userId: string,
  encryptionKey: CryptoKey,
  db: VaultDatabase = vaultDb
): Promise<Wallet | null> {
  const record = await db.wallets.where("userId").equals(userId).first();
  if (!record) return null;

  const sensitive = await decryptJSON<WalletSensitiveData>(
    record.encryptedData,
    encryptionKey
  );

  return {
    id: record.id,
    userId: record.userId,
    initialSavingsPaise: sensitive.initialSavingsPaise,
    initialSavings: sensitive.initialSavingsPaise / 100,
    currency: sensitive.currency,
    savingsGoalPaise: sensitive.savingsGoalPaise,
    savingsGoal: sensitive.savingsGoalPaise / 100,
    themeAccent: sensitive.themeAccent,
    hideBalance: sensitive.hideBalance,
    hiddenCategories: sensitive.hiddenCategories,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function saveEncryptedTransaction(
  params: {
    id?: string;
    userId: string;
    data: TransactionSensitiveData;
    createdAt?: string;
  },
  encryptionKey: CryptoKey,
  db: VaultDatabase = vaultDb
): Promise<Transaction> {
  const id = params.id ?? createId("tx");
  const createdAt = params.createdAt ?? new Date().toISOString();

  if (params.id) {
    const existing = await db.transactions.get(params.id);
    if (existing && existing.userId !== params.userId) {
      throw new Error(
        "Transaction identifier belongs to another local account."
      );
    }
  }

  const normalizedData: TransactionSensitiveData = {
    ...params.data,
    amountPaise: Math.round(params.data.amountPaise),
  };

  const encryptedData = await encryptJSON(normalizedData, encryptionKey);

  const record: TransactionRecord = {
    id,
    userId: params.userId,
    encryptedData,
    createdAt,
  };

  await db.transactions.put(record);

  return {
    id,
    userId: params.userId,
    type: normalizedData.type,
    title: normalizedData.title,
    amountPaise: normalizedData.amountPaise,
    amount: normalizedData.amountPaise / 100,
    category: normalizedData.category,
    date: normalizedData.date,
    createdAt,
    note: normalizedData.note,
    source: normalizedData.source,
  };
}

export async function getDecryptedTransactions(
  userId: string,
  encryptionKey: CryptoKey,
  db: VaultDatabase = vaultDb
): Promise<Transaction[]> {
  const records = await db.transactions
    .where("userId")
    .equals(userId)
    .toArray();

  const decrypted = await Promise.all(
    records.map(async (record) => {
      const sensitive = await decryptJSON<TransactionSensitiveData>(
        record.encryptedData,
        encryptionKey
      );
      return {
        id: record.id,
        userId: record.userId,
        type: sensitive.type,
        title: sensitive.title,
        amountPaise: sensitive.amountPaise,
        amount: sensitive.amountPaise / 100,
        category: sensitive.category,
        date: sensitive.date,
        createdAt: record.createdAt,
        note: sensitive.note,
        source: sensitive.source,
      } satisfies Transaction;
    })
  );

  return decrypted;
}

export async function deleteUserTransaction(
  userId: string,
  transactionId: string,
  db: VaultDatabase = vaultDb
): Promise<void> {
  const record = await db.transactions.get(transactionId);
  if (!record || record.userId !== userId) {
    throw new Error("Transaction not found for this account.");
  }
  await db.transactions.delete(transactionId);
}

export async function clearUserFinancialData(
  userId: string,
  db: VaultDatabase = vaultDb
): Promise<void> {
  await db.transaction("rw", db.wallets, db.transactions, async () => {
    await db.transactions.where("userId").equals(userId).delete();
    await db.wallets.where("userId").equals(userId).delete();
  });
}

export async function restoreUserBackupBundle(
  userId: string,
  bundle: BackupPlaintextBundle,
  encryptionKey: CryptoKey,
  db: VaultDatabase = vaultDb
): Promise<{ wallet: Wallet; transactions: Transaction[] }> {
  const nowIso = new Date().toISOString();

  const walletSensitive: WalletSensitiveData = {
    initialSavingsPaise: Math.max(0, Math.round(bundle.wallet.initialSavingsPaise)),
    currency: bundle.wallet.currency,
    savingsGoalPaise: bundle.wallet.savingsGoalPaise,
    themeAccent: bundle.wallet.themeAccent,
    hideBalance: bundle.wallet.hideBalance,
    hiddenCategories: bundle.wallet.hiddenCategories,
  };

  // Encrypt everything first, then replace the current account's data inside a
  // single Dexie transaction. A failure while encrypting cannot wipe data.
  const walletRecord: WalletRecord = {
    id: createId("wal"),
    userId,
    currency: bundle.wallet.currency,
    encryptedData: await encryptJSON(walletSensitive, encryptionKey),
    createdAt: bundle.wallet.createdAt || nowIso,
    updatedAt: nowIso,
  };

  // Remap imported IDs so a backup can never overwrite another local account's
  // records, even if two vaults happen to contain the same transaction IDs.
  const transactionRecords: TransactionRecord[] = [];
  const transactions: Transaction[] = [];

  for (const tx of bundle.transactions) {
    const data: TransactionSensitiveData = {
      type: tx.type,
      title: tx.title,
      amountPaise: Math.round(tx.amountPaise),
      category: tx.category,
      date: tx.date,
      note: tx.note,
      source: tx.source,
    };
    const id = createId("tx");
    const encryptedData = await encryptJSON(data, encryptionKey);
    transactionRecords.push({ id, userId, encryptedData, createdAt: tx.createdAt });
    transactions.push({
      id,
      userId,
      type: data.type,
      title: data.title,
      amountPaise: data.amountPaise,
      amount: data.amountPaise / 100,
      category: data.category,
      date: data.date,
      createdAt: tx.createdAt,
      note: data.note,
      source: data.source,
    });
  }

  await db.transaction("rw", db.wallets, db.transactions, async () => {
    await db.transactions.where("userId").equals(userId).delete();
    await db.wallets.where("userId").equals(userId).delete();
    await db.wallets.add(walletRecord);
    if (transactionRecords.length > 0) {
      await db.transactions.bulkAdd(transactionRecords);
    }
  });

  return {
    wallet: {
      id: walletRecord.id,
      userId,
      initialSavingsPaise: walletSensitive.initialSavingsPaise,
      initialSavings: walletSensitive.initialSavingsPaise / 100,
      currency: walletSensitive.currency,
      savingsGoalPaise: walletSensitive.savingsGoalPaise,
      savingsGoal: walletSensitive.savingsGoalPaise / 100,
      themeAccent: walletSensitive.themeAccent,
      hideBalance: walletSensitive.hideBalance,
      hiddenCategories: walletSensitive.hiddenCategories,
      createdAt: walletRecord.createdAt,
      updatedAt: walletRecord.updatedAt,
    },
    transactions,
  };
}
