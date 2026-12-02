import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { vaultDb } from "@/lib/database/vault-db";
import { SESSION_STORAGE_KEY, useVaultStore } from "@/stores/vault-store";

const sessionData = new Map<string, string>();
const sessionStorageMock = {
  getItem: (key: string) => sessionData.get(key) ?? null,
  setItem: (key: string, value: string) => {
    sessionData.set(key, value);
  },
  removeItem: (key: string) => {
    sessionData.delete(key);
  },
  clear: () => {
    sessionData.clear();
  },
};

function today(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function store() {
  return useVaultStore.getState();
}

beforeAll(() => {
  vi.stubGlobal("window", { sessionStorage: sessionStorageMock });
});

beforeEach(async () => {
  store().logout();
  sessionData.clear();
  await vaultDb.open();
  await vaultDb.transaction(
    "rw",
    vaultDb.users,
    vaultDb.wallets,
    vaultDb.transactions,
    async () => {
      await vaultDb.users.clear();
      await vaultDb.wallets.clear();
      await vaultDb.transactions.clear();
    }
  );
});

afterAll(async () => {
  vaultDb.close();
  vi.unstubAllGlobals();
});

describe("vault store authentication and ledger flow", () => {
  it("supports signup, one-time onboarding, add money, add expense, deletion, logout, and login", async () => {
    const credentials = {
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "vault-password-123",
    };

    await store().signup({
      ...credentials,
      confirmPassword: credentials.password,
    });
    expect(store().authStatus).toBe("needs_onboarding");
    expect(store().encryptionKey).not.toBeNull();
    expect(sessionData.has(SESSION_STORAGE_KEY)).toBe(true);

    await store().completeOnboarding({ initialSavings: 1000, currency: "INR" });
    expect(store().authStatus).toBe("authenticated");
    expect(store().wallet?.initialSavingsPaise).toBe(100_000);
    expect(store().metrics.availableBalancePaise).toBe(100_000);

    await store().addMoney({
      amount: 500,
      source: "Salary",
      date: today(),
    });
    expect(store().metrics.availableBalancePaise).toBe(150_000);
    expect(store().metrics.monthlyAddedPaise).toBe(50_000);
    expect(store().transactions).toHaveLength(1);

    await store().addExpense({
      title: "Team lunch",
      amount: 200,
      category: "Food",
      date: today(),
      note: "Monthly team meal",
    });
    expect(store().metrics.availableBalancePaise).toBe(130_000);
    expect(store().metrics.monthlyExpensesPaise).toBe(20_000);
    expect(store().metrics.categoryBreakdown[0]).toMatchObject({
      category: "Food",
      amountPaise: 20_000,
      percentage: 100,
    });

    const expense = store().transactions.find((tx) => tx.title === "Team lunch");
    expect(expense).toBeDefined();
    await store().deleteTransaction(expense!.id);
    expect(store().metrics.availableBalancePaise).toBe(150_000);
    expect(store().metrics.monthlyExpensesPaise).toBe(0);
    expect(store().transactions.map((tx) => tx.title)).not.toContain(
      "Team lunch"
    );

    store().logout();
    expect(store().authStatus).toBe("unauthenticated");
    expect(store().encryptionKey).toBeNull();
    expect(store().wallet).toBeNull();
    expect(store().transactions).toEqual([]);
    expect(sessionData.has(SESSION_STORAGE_KEY)).toBe(false);

    await store().login({
      email: credentials.email,
      password: credentials.password,
    });
    expect(store().authStatus).toBe("authenticated");
    expect(store().metrics.availableBalancePaise).toBe(150_000);
    expect(store().transactions).toHaveLength(1);
    expect(store().transactions[0].title).toBe("Salary Deposit");

    store().logout();
    await expect(
      store().login({
        email: credentials.email,
        password: "incorrect-password",
      })
    ).rejects.toThrow(/invalid email or password/i);
    expect(store().authStatus).toBe("unauthenticated");
    expect(store().encryptionKey).toBeNull();
  });

  it("locks after a simulated refresh and requires the password to restore the in-memory key", async () => {
    await store().signup({
      fullName: "Refresh User",
      email: "refresh@example.com",
      password: "refresh-password-123",
      confirmPassword: "refresh-password-123",
    });
    await store().completeOnboarding({ initialSavings: 2500, currency: "INR" });
    await store().addExpense({
      title: "Rent",
      amount: 1000,
      category: "Bills",
      date: today(),
    });

    // Simulate a page reload: session indicator survives, but the CryptoKey is
    // intentionally dropped from memory.
    useVaultStore.setState({
      authStatus: "initializing",
      isHydrated: false,
      encryptionKey: null,
      wallet: null,
      transactions: [],
      transactionsWithBalance: [],
    });

    await store().initializeAuth();
    expect(store().authStatus).toBe("locked");
    expect(store().user?.email).toBe("refresh@example.com");
    expect(store().encryptionKey).toBeNull();
    expect(store().wallet).toBeNull();
    expect(sessionData.has(SESSION_STORAGE_KEY)).toBe(true);

    await store().unlockWithPassword("refresh-password-123");
    expect(store().authStatus).toBe("authenticated");
    expect(store().encryptionKey).not.toBeNull();
    expect(store().metrics.availableBalancePaise).toBe(150_000);
    expect(store().transactions).toHaveLength(1);
  });

  it("exports an encrypted backup, survives a reset, and imports it back", async () => {
    await store().signup({
      fullName: "Backup User",
      email: "backup@example.com",
      password: "backup-account-123",
      confirmPassword: "backup-account-123",
    });
    await store().completeOnboarding({ initialSavings: 1000, currency: "INR" });
    await store().addMoney({
      amount: 500,
      source: "Salary",
      date: today(),
    });
    await store().addExpense({
      title: "Groceries",
      amount: 200,
      category: "Food",
      date: today(),
    });

    const backupPassword = "backup-file-pass-123";
    const backup = await store().exportEncryptedBackup(backupPassword);
    expect(backup.app).toBe("VAULT");
    expect(backup.version).toBe(1);
    expect(backup.userEmail).toBe("backup@example.com");
    expect(backup.payload.ciphertext).not.toContain("Groceries");

    await store().resetVaultData();
    expect(store().metrics.availableBalancePaise).toBe(0);
    expect(store().transactions).toEqual([]);

    await expect(
      store().importEncryptedBackup(JSON.stringify(backup), "wrong-backup-pass")
    ).rejects.toThrow(/unable to decrypt backup/i);

    await store().importEncryptedBackup(
      JSON.stringify(backup),
      backupPassword
    );
    expect(store().authStatus).toBe("authenticated");
    expect(store().metrics.availableBalancePaise).toBe(130_000);
    expect(store().transactions).toHaveLength(2);
    expect(store().transactions.map((tx) => tx.title).sort()).toEqual([
      "Groceries",
      "Salary Deposit",
    ]);
  });

  it("keeps two local accounts' financial records isolated", async () => {
    await store().signup({
      fullName: "Alice",
      email: "alice-ui@example.com",
      password: "alice-password-123",
      confirmPassword: "alice-password-123",
    });
    await store().completeOnboarding({ initialSavings: 1000, currency: "INR" });
    await store().addExpense({
      title: "Alice private purchase",
      amount: 100,
      category: "Shopping",
      date: today(),
    });

    store().logout();

    await store().signup({
      fullName: "Bob",
      email: "bob-ui@example.com",
      password: "bob-password-123",
      confirmPassword: "bob-password-123",
    });
    await store().completeOnboarding({ initialSavings: 2000, currency: "INR" });
    await store().addExpense({
      title: "Bob private purchase",
      amount: 50,
      category: "Transport",
      date: today(),
    });

    expect(store().metrics.availableBalancePaise).toBe(195_000);
    expect(store().transactions.map((tx) => tx.title)).toEqual([
      "Bob private purchase",
    ]);

    store().logout();
    await store().login({
      email: "alice-ui@example.com",
      password: "alice-password-123",
    });

    expect(store().metrics.availableBalancePaise).toBe(90_000);
    expect(store().transactions.map((tx) => tx.title)).toEqual([
      "Alice private purchase",
    ]);
  });
});
