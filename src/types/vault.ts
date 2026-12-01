export type TransactionType = "expense" | "income";

export type ExpenseCategory =
  | "Food"
  | "Transport"
  | "Shopping"
  | "Bills"
  | "Entertainment"
  | "Health"
  | "Education"
  | "Other";

export type ThemeAccent = "violet" | "cyan" | "emerald";

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: ExpenseCategory | "Income";
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO string for deterministic ordering within a day
  note?: string;
  source?: string;
}

export interface TransactionWithBalance extends Transaction {
  runningBalance: number;
}

export interface VaultSettings {
  currency: "INR";
  themeAccent: ThemeAccent;
  hideBalance: boolean;
  savingsGoal: number;
  hiddenCategories: ExpenseCategory[];
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
  color: string;
}

export interface SavingInsight {
  id: string;
  title: string;
  detail: string;
  tone: "positive" | "neutral" | "attention";
}
