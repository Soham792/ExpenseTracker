import { create } from "zustand";
import {
  computeFinancialMetrics,
  computeRunningBalances,
  paiseToRupees,
  rupeesToPaise,
  type FinancialMetrics,
} from "@/lib/calculations/finance";
import {
  clearRememberedSession,
  getRememberedSession,
  saveRememberedSession,
  type RememberedSession,
} from "@/lib/auth/remembered-session";
import {
  decryptBackupWithPassword,
  encryptBackupWithPassword,
} from "@/lib/crypto/vault-crypto";
import {
  authenticateLocalUser,
  clearUserFinancialData,
  createLocalUser,
  createOrUpdateWallet,
  DEFAULT_SAVINGS_GOAL_PAISE,
  deleteUserTransaction,
  getDecryptedTransactions,
  getDecryptedWallet,
  getUserById,
  restoreUserBackupBundle,
  saveEncryptedTransaction,
} from "@/lib/database/vault-db";
import {
  backupBundleSchema,
  backupFileSchema,
  expenseSchema,
  loginSchema,
  moneySchema,
  onboardingSchema,
  savingsGoalSchema,
  signupSchema,
} from "@/lib/validation/schemas";
import { toISODateLocal } from "@/lib/utils";
import type {
  AuthUser,
  BackupPlaintextBundle,
  EncryptedBackupFile,
  ExpenseCategory,
  SupportedCurrency,
  ThemeAccent,
  Transaction,
  TransactionWithBalance,
  VaultSettings,
  Wallet,
} from "@/types/vault";

export const SESSION_STORAGE_KEY = "vault_auth_session_v1";

export type AuthStatus =
  | "initializing"
  | "unauthenticated"
  | "locked"
  | "needs_onboarding"
  | "authenticated";

interface SessionIndicator {
  userId: string;
  email: string;
  fullName: string;
}

export interface AddExpenseInput {
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  note?: string;
}

export interface AddMoneyInput {
  amount: number;
  source?: string;
  date: string;
}

const DEFAULT_SETTINGS: VaultSettings = {
  currency: "INR",
  themeAccent: "violet",
  hideBalance: false,
  savingsGoal: paiseToRupees(DEFAULT_SAVINGS_GOAL_PAISE),
  hiddenCategories: [],
};

const EMPTY_METRICS: FinancialMetrics = computeFinancialMetrics(
  [],
  "2026-12-01",
  0
);

function readSessionIndicator(): SessionIndicator | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionIndicator>;
    if (parsed.userId && parsed.email && parsed.fullName) {
      return {
        userId: parsed.userId,
        email: parsed.email,
        fullName: parsed.fullName,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeSessionIndicator(user: AuthUser): void {
  if (typeof window === "undefined") return;
  try {
    const indicator: SessionIndicator = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
    };
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(indicator)
    );
  } catch {
    // Ignore storage restriction errors
  }
}

function clearSessionIndicator(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function buildSettingsFromWallet(wallet: Wallet | null): VaultSettings {
  if (!wallet) return DEFAULT_SETTINGS;
  return {
    currency: wallet.currency,
    themeAccent: wallet.themeAccent,
    hideBalance: wallet.hideBalance,
    savingsGoal: wallet.savingsGoal,
    hiddenCategories: wallet.hiddenCategories,
  };
}

interface VaultStoreState {
  authStatus: AuthStatus;
  isHydrated: boolean;
  isBusy: boolean;
  user: AuthUser | null;
  encryptionKey: CryptoKey | null; // Held in memory ONLY while authenticated
  wallet: Wallet | null;
  transactions: Transaction[];
  transactionsWithBalance: TransactionWithBalance[];
  settings: VaultSettings;
  metrics: FinancialMetrics;
  referenceDate: string;
  expenseModalOpen: boolean;
  moneyModalOpen: boolean;

  setExpenseModalOpen: (open: boolean) => void;
  setMoneyModalOpen: (open: boolean) => void;

  initializeAuth: () => Promise<void>;
  signup: (input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  login: (
    input: { email: string; password: string },
    options?: { remember?: boolean }
  ) => Promise<void>;
  unlockWithPassword: (
    password: string,
    options?: { remember?: boolean }
  ) => Promise<void>;
  logout: () => void;
  completeOnboarding: (input: {
    initialSavings: number;
    currency: SupportedCurrency;
  }) => Promise<void>;

  addExpense: (input: AddExpenseInput) => Promise<void>;
  addMoney: (input: AddMoneyInput) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  toggleHideBalance: () => Promise<void>;
  setThemeAccent: (accent: ThemeAccent) => Promise<void>;
  setSavingsGoal: (goal: number) => Promise<void>;
  toggleCategoryVisibility: (category: ExpenseCategory) => Promise<void>;
  resetVaultData: () => Promise<void>;

  exportEncryptedBackup: (backupPassword: string) => Promise<EncryptedBackupFile>;
  importEncryptedBackup: (
    rawJson: string,
    backupPassword: string
  ) => Promise<void>;
}

let initPromise: Promise<void> | null = null;

function computeDerived(
  transactions: Transaction[],
  wallet: Wallet | null,
  referenceDate: string
) {
  const initialSavingsPaise = wallet?.initialSavingsPaise ?? 0;
  return {
    settings: buildSettingsFromWallet(wallet),
    metrics: computeFinancialMetrics(
      transactions,
      referenceDate,
      initialSavingsPaise
    ),
    transactionsWithBalance: computeRunningBalances(
      transactions,
      initialSavingsPaise
    ),
  };
}

type RestoredSessionState = Partial<VaultStoreState> | null;

async function restoreRememberedSession(
  user: AuthUser,
  session: RememberedSession,
  today: string
): Promise<RestoredSessionState> {
  try {
    const wallet = await getDecryptedWallet(
      user.id,
      session.encryptionKey
    );

    if (!wallet) {
      return {
        authStatus: "needs_onboarding",
        isHydrated: true,
        referenceDate: today,
        user,
        encryptionKey: session.encryptionKey,
        wallet: null,
        transactions: [],
        transactionsWithBalance: [],
        settings: DEFAULT_SETTINGS,
        metrics: computeFinancialMetrics([], today, 0),
      };
    }

    const transactions = await getDecryptedTransactions(
      user.id,
      session.encryptionKey
    );

    return {
      authStatus: "authenticated",
      isHydrated: true,
      referenceDate: today,
      user,
      encryptionKey: session.encryptionKey,
      wallet,
      transactions,
      ...computeDerived(transactions, wallet, today),
    };
  } catch {
    // The stored key no longer matches this account (or the records were
    // replaced). Fall back to the password screen and forget the device key.
    return null;
  }
}

export const useVaultStore = create<VaultStoreState>((set, get) => ({
  authStatus: "initializing",
  isHydrated: false,
  isBusy: false,
  user: null,
  encryptionKey: null,
  wallet: null,
  transactions: [],
  transactionsWithBalance: [],
  settings: DEFAULT_SETTINGS,
  metrics: EMPTY_METRICS,
  referenceDate: "2026-12-01",
  expenseModalOpen: false,
  moneyModalOpen: false,

  setExpenseModalOpen: (open) => set({ expenseModalOpen: open }),
  setMoneyModalOpen: (open) => set({ moneyModalOpen: open }),

  initializeAuth: async () => {
    const currentStatus = get().authStatus;
    if (currentStatus !== "initializing") return;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      const today = toISODateLocal(new Date());
      const emptyState = {
        isHydrated: true,
        referenceDate: today,
        wallet: null,
        transactions: [],
        transactionsWithBalance: [],
        settings: DEFAULT_SETTINGS,
        metrics: computeFinancialMetrics([], today, 0),
      };

      try {
        const session = readSessionIndicator();
        const remembered = await getRememberedSession(session?.userId);

        if (session) {
          const existingUser = await getUserById(session.userId);

          if (!existingUser) {
            clearSessionIndicator();
          } else if (remembered) {
            // Same-tab refresh with "Keep me signed in" enabled: reopen the
            // vault with the key stored on this device.
            const restored = await restoreRememberedSession(
              existingUser,
              remembered,
              today
            );
            if (restored) {
              writeSessionIndicator(existingUser);
              set(restored);
              return;
            }
            void clearRememberedSession();
            set({
              authStatus: "locked",
              ...emptyState,
              user: existingUser,
              encryptionKey: null,
            });
            return;
          } else {
            // Session indicator exists from same browser tab refresh,
            // but encryption key is never persisted and must be unlocked in memory.
            set({
              authStatus: "locked",
              ...emptyState,
              user: existingUser,
              encryptionKey: null,
            });
            return;
          }
        }

        // No tab session: a remembered device session lets a reopened tab or
        // browser start straight on the dashboard.
        if (remembered) {
          const existingUser = await getUserById(remembered.userId);
          if (existingUser) {
            const restored = await restoreRememberedSession(
              existingUser,
              remembered,
              today
            );
            if (restored) {
              writeSessionIndicator(existingUser);
              set(restored);
              return;
            }
          }
          void clearRememberedSession();
        }

        set({
          authStatus: "unauthenticated",
          ...emptyState,
          user: null,
          encryptionKey: null,
        });
      } catch {
        clearSessionIndicator();
        set({
          authStatus: "unauthenticated",
          isHydrated: true,
          referenceDate: today,
        });
      } finally {
        initPromise = null;
      }
    })();

    return initPromise;
  },

  signup: async (input) => {
    const parsed = signupSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid signup input.");
    }

    set({ isBusy: true });
    try {
      const today = toISODateLocal(new Date());
      const { user, encryptionKey } = await createLocalUser({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        password: parsed.data.password,
      });

      writeSessionIndicator(user);
      void clearRememberedSession();

      set({
        authStatus: "needs_onboarding",
        isHydrated: true,
        referenceDate: today,
        user,
        encryptionKey,
        wallet: null,
        transactions: [],
        transactionsWithBalance: [],
        settings: DEFAULT_SETTINGS,
        metrics: computeFinancialMetrics([], today, 0),
      });
    } finally {
      set({ isBusy: false });
    }
  },

  login: async (input, options) => {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid login input.");
    }

    set({ isBusy: true });
    try {
      const today = toISODateLocal(new Date());
      const { user, encryptionKey } = await authenticateLocalUser({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      writeSessionIndicator(user);

      if (options?.remember) {
        await saveRememberedSession(user, encryptionKey);
      } else {
        await clearRememberedSession();
      }

      const wallet = await getDecryptedWallet(user.id, encryptionKey);
      if (!wallet) {
        set({
          authStatus: "needs_onboarding",
          isHydrated: true,
          referenceDate: today,
          user,
          encryptionKey,
          wallet: null,
          transactions: [],
          transactionsWithBalance: [],
          settings: DEFAULT_SETTINGS,
          metrics: computeFinancialMetrics([], today, 0),
        });
        return;
      }

      const transactions = await getDecryptedTransactions(
        user.id,
        encryptionKey
      );

      set({
        authStatus: "authenticated",
        isHydrated: true,
        referenceDate: today,
        user,
        encryptionKey,
        wallet,
        transactions,
        ...computeDerived(transactions, wallet, today),
      });
    } finally {
      set({ isBusy: false });
    }
  },

  unlockWithPassword: async (password, options) => {
    const currentUser = get().user;
    if (!currentUser) {
      throw new Error("No active session found. Please log in again.");
    }
    await get().login({ email: currentUser.email, password }, options);
  },

  logout: () => {
    clearSessionIndicator();
    void clearRememberedSession();
    const today = toISODateLocal(new Date());
    set({
      authStatus: "unauthenticated",
      isHydrated: true,
      user: null,
      encryptionKey: null,
      wallet: null,
      transactions: [],
      transactionsWithBalance: [],
      settings: DEFAULT_SETTINGS,
      metrics: computeFinancialMetrics([], today, 0),
      expenseModalOpen: false,
      moneyModalOpen: false,
    });
  },

  completeOnboarding: async (input) => {
    const parsed = onboardingSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(
        parsed.error.issues[0]?.message ?? "Enter a valid initial savings amount."
      );
    }

    const { user, encryptionKey, referenceDate } = get();
    if (!user || !encryptionKey) {
      throw new Error("Session expired. Please log in again.");
    }

    set({ isBusy: true });
    try {
      const initialSavingsPaise = rupeesToPaise(parsed.data.initialSavings);
      const suggestedGoalPaise = Math.max(
        DEFAULT_SAVINGS_GOAL_PAISE,
        initialSavingsPaise > 0
          ? Math.round(initialSavingsPaise * 1.25)
          : DEFAULT_SAVINGS_GOAL_PAISE
      );

      const wallet = await createOrUpdateWallet(
        {
          userId: user.id,
          initialSavingsPaise,
          currency: parsed.data.currency,
          savingsGoalPaise: suggestedGoalPaise,
        },
        encryptionKey
      );

      const transactions = await getDecryptedTransactions(
        user.id,
        encryptionKey
      );

      set({
        authStatus: "authenticated",
        wallet,
        transactions,
        ...computeDerived(transactions, wallet, referenceDate),
      });
    } finally {
      set({ isBusy: false });
    }
  },

  addExpense: async (input) => {
    const parsed = expenseSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid expense.");
    }

    const { user, encryptionKey, wallet, transactions } = get();
    if (!user || !encryptionKey) {
      throw new Error("You must be logged in to add an expense.");
    }

    const today = toISODateLocal(new Date());
    const saved = await saveEncryptedTransaction(
      {
        userId: user.id,
        data: {
          type: "expense",
          title: parsed.data.title,
          amountPaise: rupeesToPaise(parsed.data.amount),
          category: parsed.data.category as ExpenseCategory,
          date: parsed.data.date,
          note: parsed.data.note || undefined,
        },
      },
      encryptionKey
    );

    const nextTransactions = [saved, ...transactions];
    set({
      referenceDate: today,
      transactions: nextTransactions,
      ...computeDerived(nextTransactions, wallet, today),
    });
  },

  addMoney: async (input) => {
    const parsed = moneySchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid income entry.");
    }

    const { user, encryptionKey, wallet, transactions } = get();
    if (!user || !encryptionKey) {
      throw new Error("You must be logged in to add money.");
    }

    const today = toISODateLocal(new Date());
    const cleanSource = parsed.data.source?.trim();
    const title = cleanSource ? `${cleanSource} Deposit` : "Money Added";

    const saved = await saveEncryptedTransaction(
      {
        userId: user.id,
        data: {
          type: "income",
          title,
          amountPaise: rupeesToPaise(parsed.data.amount),
          category: "Income",
          date: parsed.data.date,
          source: cleanSource || undefined,
        },
      },
      encryptionKey
    );

    const nextTransactions = [saved, ...transactions];
    set({
      referenceDate: today,
      transactions: nextTransactions,
      ...computeDerived(nextTransactions, wallet, today),
    });
  },

  deleteTransaction: async (id) => {
    const { user, wallet, transactions } = get();
    if (!user) {
      throw new Error("You must be logged in to delete transactions.");
    }

    await deleteUserTransaction(user.id, id);
    const today = toISODateLocal(new Date());
    const nextTransactions = transactions.filter((tx) => tx.id !== id);
    set({
      referenceDate: today,
      transactions: nextTransactions,
      ...computeDerived(nextTransactions, wallet, today),
    });
  },

  toggleHideBalance: async () => {
    const { user, encryptionKey, wallet, transactions, referenceDate } = get();
    if (!user || !encryptionKey || !wallet) return;

    const updated = await createOrUpdateWallet(
      {
        userId: user.id,
        initialSavingsPaise: wallet.initialSavingsPaise,
        currency: wallet.currency,
        savingsGoalPaise: wallet.savingsGoalPaise,
        themeAccent: wallet.themeAccent,
        hideBalance: !wallet.hideBalance,
        hiddenCategories: wallet.hiddenCategories,
      },
      encryptionKey
    );

    set({
      wallet: updated,
      ...computeDerived(transactions, updated, referenceDate),
    });
  },

  setThemeAccent: async (themeAccent) => {
    const { user, encryptionKey, wallet, transactions, referenceDate } = get();
    if (!user || !encryptionKey || !wallet) {
      set((s) => ({ settings: { ...s.settings, themeAccent } }));
      return;
    }

    const updated = await createOrUpdateWallet(
      {
        userId: user.id,
        initialSavingsPaise: wallet.initialSavingsPaise,
        currency: wallet.currency,
        savingsGoalPaise: wallet.savingsGoalPaise,
        themeAccent,
        hideBalance: wallet.hideBalance,
        hiddenCategories: wallet.hiddenCategories,
      },
      encryptionKey
    );

    set({
      wallet: updated,
      ...computeDerived(transactions, updated, referenceDate),
    });
  },

  setSavingsGoal: async (goal) => {
    const parsed = savingsGoalSchema.safeParse({ goal });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid savings goal.");
    }

    const { user, encryptionKey, wallet, transactions, referenceDate } = get();
    if (!user || !encryptionKey || !wallet) return;

    const updated = await createOrUpdateWallet(
      {
        userId: user.id,
        initialSavingsPaise: wallet.initialSavingsPaise,
        currency: wallet.currency,
        savingsGoalPaise: rupeesToPaise(parsed.data.goal),
        themeAccent: wallet.themeAccent,
        hideBalance: wallet.hideBalance,
        hiddenCategories: wallet.hiddenCategories,
      },
      encryptionKey
    );

    set({
      wallet: updated,
      ...computeDerived(transactions, updated, referenceDate),
    });
  },

  toggleCategoryVisibility: async (category) => {
    const { user, encryptionKey, wallet, transactions, referenceDate } = get();
    if (!user || !encryptionKey || !wallet) return;

    const exists = wallet.hiddenCategories.includes(category);
    const nextHidden = exists
      ? wallet.hiddenCategories.filter((c) => c !== category)
      : [...wallet.hiddenCategories, category];

    const updated = await createOrUpdateWallet(
      {
        userId: user.id,
        initialSavingsPaise: wallet.initialSavingsPaise,
        currency: wallet.currency,
        savingsGoalPaise: wallet.savingsGoalPaise,
        themeAccent: wallet.themeAccent,
        hideBalance: wallet.hideBalance,
        hiddenCategories: nextHidden,
      },
      encryptionKey
    );

    set({
      wallet: updated,
      ...computeDerived(transactions, updated, referenceDate),
    });
  },

  resetVaultData: async () => {
    const { user, encryptionKey, referenceDate } = get();
    if (!user || !encryptionKey) {
      throw new Error("You must be logged in.");
    }

    await clearUserFinancialData(user.id);
    const wallet = await createOrUpdateWallet(
      {
        userId: user.id,
        initialSavingsPaise: 0,
        currency: "INR",
        savingsGoalPaise: DEFAULT_SAVINGS_GOAL_PAISE,
      },
      encryptionKey
    );

    set({
      wallet,
      transactions: [],
      ...computeDerived([], wallet, referenceDate),
    });
  },

  exportEncryptedBackup: async (backupPassword) => {
    if (!backupPassword || backupPassword.length < 8) {
      throw new Error("Enter a backup password (at least 8 characters).");
    }

    const { user, wallet, transactions } = get();
    if (!user || !wallet) {
      throw new Error("No active wallet found to export.");
    }

    const bundle: BackupPlaintextBundle = {
      wallet: {
        initialSavingsPaise: wallet.initialSavingsPaise,
        currency: wallet.currency,
        savingsGoalPaise: wallet.savingsGoalPaise,
        themeAccent: wallet.themeAccent,
        hideBalance: wallet.hideBalance,
        hiddenCategories: wallet.hiddenCategories,
        createdAt: wallet.createdAt,
        updatedAt: wallet.updatedAt,
      },
      transactions: transactions.map((tx) => ({
        id: tx.id,
        type: tx.type,
        title: tx.title,
        amountPaise: tx.amountPaise,
        category: tx.category,
        date: tx.date,
        note: tx.note,
        source: tx.source,
        createdAt: tx.createdAt,
      })),
    };

    const { salt, payload } = await encryptBackupWithPassword(
      bundle,
      backupPassword
    );

    return {
      app: "VAULT",
      version: 1,
      exportedAt: new Date().toISOString(),
      userEmail: user.email,
      salt,
      payload,
    };
  },

  importEncryptedBackup: async (rawJson, backupPassword) => {
    if (!backupPassword) {
      throw new Error("Enter the backup password to decrypt this file.");
    }

    const { user, encryptionKey } = get();
    if (!user || !encryptionKey) {
      throw new Error("You must be logged in to import a backup.");
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJson);
    } catch {
      throw new Error("Selected file is not valid JSON.");
    }

    const fileResult = backupFileSchema.safeParse(parsedJson);
    if (!fileResult.success) {
      throw new Error("This file is not a valid VAULT encrypted backup.");
    }

    let decrypted: unknown;
    try {
      decrypted = await decryptBackupWithPassword<BackupPlaintextBundle>(
        fileResult.data.payload,
        fileResult.data.salt,
        backupPassword
      );
    } catch {
      throw new Error(
        "Unable to decrypt backup. Check your backup password and try again."
      );
    }

    const bundleResult = backupBundleSchema.safeParse(decrypted);
    if (!bundleResult.success) {
      throw new Error("Decrypted backup contents are invalid or corrupted.");
    }

    const { wallet, transactions } = await restoreUserBackupBundle(
      user.id,
      bundleResult.data as BackupPlaintextBundle,
      encryptionKey
    );

    const today = toISODateLocal(new Date());
    set({
      authStatus: "authenticated",
      referenceDate: today,
      wallet,
      transactions,
      ...computeDerived(transactions, wallet, today),
    });
  },
}));
