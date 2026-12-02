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

export type SupportedCurrency = "INR";

export interface EncryptedPayload {
  iv: string; // Base64 12-byte IV
  ciphertext: string; // Base64 AES-GCM ciphertext + auth tag
}

export interface UserRecord {
  id: string;
  fullName: string;
  email: string; // normalized lowercase
  salt: string; // Base64 16-byte PBKDF2 salt
  passwordVerifier: string; // Base64 verifier hash derived separately from encryption key
  createdAt: string; // ISO string
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface WalletSensitiveData {
  initialSavingsPaise: number;
  currency: SupportedCurrency;
  savingsGoalPaise: number;
  themeAccent: ThemeAccent;
  hideBalance: boolean;
  hiddenCategories: ExpenseCategory[];
}

export interface WalletRecord {
  id: string;
  userId: string;
  currency: SupportedCurrency;
  encryptedData: EncryptedPayload;
  createdAt: string;
  updatedAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  initialSavingsPaise: number;
  initialSavings: number;
  currency: SupportedCurrency;
  savingsGoalPaise: number;
  savingsGoal: number;
  themeAccent: ThemeAccent;
  hideBalance: boolean;
  hiddenCategories: ExpenseCategory[];
  createdAt: string;
  updatedAt: string;
}

export interface TransactionSensitiveData {
  type: TransactionType;
  title: string;
  amountPaise: number;
  category: ExpenseCategory | "Income";
  date: string; // YYYY-MM-DD
  note?: string;
  source?: string;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  encryptedData: EncryptedPayload;
  createdAt: string; // ISO string
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  title: string;
  amount: number; // Rupees (paise / 100) for display compatibility
  amountPaise: number; // Exact integer paise
  category: ExpenseCategory | "Income";
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO string for deterministic ordering within a day
  note?: string;
  source?: string;
}

export interface TransactionWithBalance extends Transaction {
  runningBalance: number;
  runningBalancePaise: number;
}

export interface VaultSettings {
  currency: SupportedCurrency;
  themeAccent: ThemeAccent;
  hideBalance: boolean;
  savingsGoal: number;
  hiddenCategories: ExpenseCategory[];
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  amount: number;
  amountPaise: number;
  percentage: number;
  color: string;
}

export interface SavingInsight {
  id: string;
  title: string;
  detail: string;
  tone: "positive" | "neutral" | "attention";
}

export interface EncryptedBackupFile {
  app: "VAULT";
  version: 1;
  exportedAt: string;
  userEmail: string;
  salt: string;
  payload: EncryptedPayload;
}

export interface BackupPlaintextBundle {
  wallet: {
    initialSavingsPaise: number;
    currency: SupportedCurrency;
    savingsGoalPaise: number;
    themeAccent: ThemeAccent;
    hideBalance: boolean;
    hiddenCategories: ExpenseCategory[];
    createdAt: string;
    updatedAt: string;
  };
  transactions: Array<{
    id: string;
    type: TransactionType;
    title: string;
    amountPaise: number;
    category: ExpenseCategory | "Income";
    date: string;
    note?: string;
    source?: string;
    createdAt: string;
  }>;
}
