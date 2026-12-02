import { z } from "zod";
import { ALL_EXPENSE_CATEGORIES } from "@/lib/categories";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateStr: string): boolean {
  if (!isoDateRegex.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Currency amounts are persisted as integer paise, so anything finer than
 * two decimal places is rejected rather than silently rounded.
 */
function hasAtMostTwoDecimals(value: number): boolean {
  const scaled = Math.abs(value) * 100;
  return Math.abs(scaled - Math.round(scaled)) < 1e-4;
}

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(80, "Full name is too long."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const onboardingSchema = z.object({
  initialSavings: z
    .number({ message: "Enter a valid savings amount." })
    .finite("Amount must be finite.")
    .min(0, "Initial savings cannot be negative.")
    .max(10_000_000_000, "Amount exceeds supported maximum.")
    .refine(hasAtMostTwoDecimals, "Use at most 2 decimal places."),
  currency: z.literal("INR"),
});

export const expenseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter an expense title.")
    .max(100, "Title must be 100 characters or fewer."),
  amount: z
    .number({ message: "Enter a valid amount." })
    .finite("Amount must be finite.")
    .gt(0, "Amount must be greater than ₹0.")
    .max(1_000_000_000, "Amount exceeds supported maximum.")
    .refine(hasAtMostTwoDecimals, "Use at most 2 decimal places."),
  category: z.enum(ALL_EXPENSE_CATEGORIES as [string, ...string[]], {
    message: "Select a valid category.",
  }),
  date: z
    .string()
    .refine(isValidCalendarDate, "Select a valid calendar date."),
  note: z
    .string()
    .trim()
    .max(240, "Note must be 240 characters or fewer.")
    .optional(),
});

export const moneySchema = z.object({
  amount: z
    .number({ message: "Enter a valid amount." })
    .finite("Amount must be finite.")
    .gt(0, "Amount must be greater than ₹0.")
    .max(1_000_000_000, "Amount exceeds supported maximum.")
    .refine(hasAtMostTwoDecimals, "Use at most 2 decimal places."),
  source: z
    .string()
    .trim()
    .max(80, "Source must be 80 characters or fewer.")
    .optional(),
  date: z
    .string()
    .refine(isValidCalendarDate, "Select a valid calendar date."),
});

export const savingsGoalSchema = z.object({
  goal: z
    .number({ message: "Enter a valid goal amount." })
    .finite("Goal must be finite.")
    .gt(0, "Savings goal must be greater than ₹0.")
    .max(10_000_000_000, "Goal exceeds supported maximum.")
    .refine(hasAtMostTwoDecimals, "Use at most 2 decimal places."),
});

export const encryptedPayloadSchema = z.object({
  iv: z.string().min(1),
  ciphertext: z.string().min(1),
});

export const backupFileSchema = z.object({
  app: z.literal("VAULT"),
  version: z.literal(1),
  exportedAt: z.string().min(1),
  userEmail: z.string().min(1),
  salt: z.string().min(1),
  payload: encryptedPayloadSchema,
});

export const backupBundleSchema = z
  .object({
    wallet: z.object({
      initialSavingsPaise: z.number().int().min(0),
      currency: z.literal("INR"),
      savingsGoalPaise: z.number().int().positive(),
      themeAccent: z.enum(["violet", "cyan", "emerald"]),
      hideBalance: z.boolean(),
      hiddenCategories: z.array(
        z.enum(ALL_EXPENSE_CATEGORIES as [string, ...string[]])
      ),
      createdAt: z.string().min(1),
      updatedAt: z.string().min(1),
    }),
    transactions: z.array(
      z.object({
        id: z.string().min(1),
        type: z.enum(["income", "expense"]),
        title: z.string().min(1),
        amountPaise: z.number().int().positive(),
        category: z.union([
          z.literal("Income"),
          z.enum(ALL_EXPENSE_CATEGORIES as [string, ...string[]]),
        ]),
        date: z.string().refine(isValidCalendarDate),
        note: z.string().optional(),
        source: z.string().optional(),
        createdAt: z.string().min(1),
      })
    ),
  })
  .superRefine((bundle, ctx) => {
    const ids = new Set<string>();
    for (const tx of bundle.transactions) {
      if (ids.has(tx.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["transactions"],
          message: "Backup contains duplicate transaction identifiers.",
        });
        return;
      }
      ids.add(tx.id);
    }
  });
