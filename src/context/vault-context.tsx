"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  computeRunningBalances,
  computeVaultMetrics,
  createInitialTransactions,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_SETTINGS,
  INITIAL_OPENING_BALANCE,
  type VaultMetrics,
} from "@/lib/mock-data";
import { toISODateLocal } from "@/lib/utils";
import type {
  ExpenseCategory,
  ThemeAccent,
  Transaction,
  TransactionWithBalance,
  VaultSettings,
} from "@/types/vault";

const STORAGE_KEY = "vault-finance-state-v1";

interface VaultStoreState {
  isHydrated: boolean;
  transactions: Transaction[];
  settings: VaultSettings;
  referenceDate: string;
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

interface VaultContextValue {
  isHydrated: boolean;
  referenceDate: string;
  transactions: Transaction[];
  transactionsWithBalance: TransactionWithBalance[];
  settings: VaultSettings;
  metrics: VaultMetrics;
  expenseModalOpen: boolean;
  setExpenseModalOpen: (open: boolean) => void;
  moneyModalOpen: boolean;
  setMoneyModalOpen: (open: boolean) => void;
  addExpense: (input: AddExpenseInput) => void;
  addMoney: (input: AddMoneyInput) => void;
  deleteTransaction: (id: string) => void;
  toggleHideBalance: () => void;
  setThemeAccent: (accent: ThemeAccent) => void;
  setSavingsGoal: (goal: number) => void;
  toggleCategoryVisibility: (category: ExpenseCategory) => void;
  resetDemoData: () => void;
}

const SERVER_SNAPSHOT: VaultStoreState = {
  isHydrated: false,
  transactions: createInitialTransactions(DEFAULT_REFERENCE_DATE),
  settings: DEFAULT_SETTINGS,
  referenceDate: DEFAULT_REFERENCE_DATE,
};

let clientSnapshot: VaultStoreState | null = null;
const listeners = new Set<() => void>();

function initClientSnapshot(): VaultStoreState {
  if (clientSnapshot) return clientSnapshot;
  const today = toISODateLocal(new Date());
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VaultStoreState>;
      if (Array.isArray(parsed.transactions) && parsed.settings) {
        clientSnapshot = {
          isHydrated: true,
          transactions: parsed.transactions,
          settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
          referenceDate: today,
        };
        return clientSnapshot;
      }
    }
  } catch {
    // Ignore malformed localStorage
  }

  clientSnapshot = {
    isHydrated: true,
    transactions: createInitialTransactions(today),
    settings: DEFAULT_SETTINGS,
    referenceDate: today,
  };
  return clientSnapshot;
}

function updateStore(updater: (prev: VaultStoreState) => VaultStoreState) {
  const current = initClientSnapshot();
  const next = updater(current);
  clientSnapshot = next;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        transactions: next.transactions,
        settings: next.settings,
        referenceDate: next.referenceDate,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): VaultStoreState {
  return initClientSnapshot();
}

function getServerSnapshot(): VaultStoreState {
  return SERVER_SNAPSHOT;
}

const VaultContext = createContext<VaultContextValue | null>(null);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const store = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [moneyModalOpen, setMoneyModalOpen] = useState(false);

  const addExpense = useCallback((input: AddExpenseInput) => {
    const nowIso = new Date().toISOString();
    const newTx: Transaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: "expense",
      title: input.title.trim(),
      amount: Number(input.amount),
      category: input.category,
      date: input.date,
      createdAt: nowIso,
      note: input.note?.trim() || undefined,
    };
    updateStore((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
  }, []);

  const addMoney = useCallback((input: AddMoneyInput) => {
    const nowIso = new Date().toISOString();
    const cleanSource = input.source?.trim();
    const title = cleanSource ? `${cleanSource} Deposit` : "Money Added";
    const newTx: Transaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: "income",
      title,
      amount: Number(input.amount),
      category: "Income",
      date: input.date,
      createdAt: nowIso,
      source: cleanSource || undefined,
    };
    updateStore((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    updateStore((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
  }, []);

  const toggleHideBalance = useCallback(() => {
    updateStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        hideBalance: !prev.settings.hideBalance,
      },
    }));
  }, []);

  const setThemeAccent = useCallback((themeAccent: ThemeAccent) => {
    updateStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        themeAccent,
      },
    }));
  }, []);

  const setSavingsGoal = useCallback((savingsGoal: number) => {
    if (!Number.isFinite(savingsGoal) || savingsGoal <= 0) return;
    updateStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        savingsGoal,
      },
    }));
  }, []);

  const toggleCategoryVisibility = useCallback((category: ExpenseCategory) => {
    updateStore((prev) => {
      const exists = prev.settings.hiddenCategories.includes(category);
      return {
        ...prev,
        settings: {
          ...prev.settings,
          hiddenCategories: exists
            ? prev.settings.hiddenCategories.filter((c) => c !== category)
            : [...prev.settings.hiddenCategories, category],
        },
      };
    });
  }, []);

  const resetDemoData = useCallback(() => {
    const today = toISODateLocal(new Date());
    clientSnapshot = {
      isHydrated: true,
      referenceDate: today,
      transactions: createInitialTransactions(today),
      settings: DEFAULT_SETTINGS,
    };
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    listeners.forEach((listener) => listener());
  }, []);

  const metrics = useMemo(
    () =>
      computeVaultMetrics(
        store.transactions,
        store.referenceDate,
        INITIAL_OPENING_BALANCE
      ),
    [store.transactions, store.referenceDate]
  );

  const transactionsWithBalance = useMemo(
    () => computeRunningBalances(store.transactions, INITIAL_OPENING_BALANCE),
    [store.transactions]
  );

  const value = useMemo<VaultContextValue>(
    () => ({
      isHydrated: store.isHydrated,
      referenceDate: store.referenceDate,
      transactions: store.transactions,
      transactionsWithBalance,
      settings: store.settings,
      metrics,
      expenseModalOpen,
      setExpenseModalOpen,
      moneyModalOpen,
      setMoneyModalOpen,
      addExpense,
      addMoney,
      deleteTransaction,
      toggleHideBalance,
      setThemeAccent,
      setSavingsGoal,
      toggleCategoryVisibility,
      resetDemoData,
    }),
    [
      store.isHydrated,
      store.referenceDate,
      store.transactions,
      transactionsWithBalance,
      store.settings,
      metrics,
      expenseModalOpen,
      moneyModalOpen,
      addExpense,
      addMoney,
      deleteTransaction,
      toggleHideBalance,
      setThemeAccent,
      setSavingsGoal,
      toggleCategoryVisibility,
      resetDemoData,
    ]
  );

  return (
    <VaultContext.Provider value={value}>{children}</VaultContext.Provider>
  );
}

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) {
    throw new Error("useVault must be used within a VaultProvider");
  }
  return ctx;
}
