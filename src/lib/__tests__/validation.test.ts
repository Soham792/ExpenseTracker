import { describe, expect, it } from "vitest";
import {
  backupBundleSchema,
  backupFileSchema,
  expenseSchema,
  loginSchema,
  moneySchema,
  onboardingSchema,
  signupSchema,
} from "@/lib/validation/schemas";

describe("authentication validation", () => {
  it("requires matching signup passwords and a valid email", () => {
    const mismatch = signupSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "password-123",
      confirmPassword: "password-124",
    });
    expect(mismatch.success).toBe(false);

    const invalidEmail = signupSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "not-an-email",
      password: "password-123",
      confirmPassword: "password-123",
    });
    expect(invalidEmail.success).toBe(false);

    const valid = signupSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "  AARAV@Example.com ",
      password: "password-123",
      confirmPassword: "password-123",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("aarav@example.com");
    }
  });

  it("requires email and password on login", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(
      false
    );
    expect(
      loginSchema.safeParse({
        email: "aarav@example.com",
        password: "password-123",
      }).success
    ).toBe(true);
  });
});

describe("money validation", () => {
  it("accepts zero initial savings and rejects negative amounts", () => {
    expect(
      onboardingSchema.safeParse({ initialSavings: 0, currency: "INR" }).success
    ).toBe(true);
    expect(
      onboardingSchema.safeParse({ initialSavings: -1, currency: "INR" }).success
    ).toBe(false);
  });

  it("rejects non-positive expenses, invalid dates, and sub-paise precision", () => {
    const base = {
      title: "Coffee",
      amount: 250,
      category: "Food",
      date: "2026-01-10",
    };

    expect(expenseSchema.safeParse(base).success).toBe(true);
    expect(expenseSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(expenseSchema.safeParse({ ...base, amount: -10 }).success).toBe(
      false
    );
    expect(expenseSchema.safeParse({ ...base, amount: 10.005 }).success).toBe(
      false
    );
    expect(expenseSchema.safeParse({ ...base, date: "2026-02-30" }).success).toBe(
      false
    );
    expect(expenseSchema.safeParse({ ...base, title: "  " }).success).toBe(
      false
    );
    expect(expenseSchema.safeParse({ ...base, category: "Crypto" }).success).toBe(
      false
    );
  });

  it("validates income amounts and dates", () => {
    expect(
      moneySchema.safeParse({
        amount: 5000,
        source: "Salary",
        date: "2026-01-01",
      }).success
    ).toBe(true);
    expect(
      moneySchema.safeParse({
        amount: 0,
        date: "2026-01-01",
      }).success
    ).toBe(false);
    expect(
      moneySchema.safeParse({
        amount: 5000,
        date: "2026-13-01",
      }).success
    ).toBe(false);
  });
});

describe("backup validation", () => {
  const encryptedFile = {
    app: "VAULT",
    version: 1,
    exportedAt: "2026-01-01T00:00:00.000Z",
    userEmail: "aarav@example.com",
    salt: "c2FsdA==",
    payload: {
      iv: "aXY=",
      ciphertext: "Y2lwaGVy",
    },
  };

  it("accepts a well-formed encrypted backup envelope", () => {
    expect(backupFileSchema.safeParse(encryptedFile).success).toBe(true);
  });

  it("rejects unknown backup formats", () => {
    expect(
      backupFileSchema.safeParse({ ...encryptedFile, app: "OTHER" }).success
    ).toBe(false);
    expect(
      backupFileSchema.safeParse({ ...encryptedFile, version: 2 }).success
    ).toBe(false);
  });

  it("rejects duplicate transaction IDs inside a decrypted bundle", () => {
    const duplicateBundle = {
      wallet: {
        initialSavingsPaise: 0,
        currency: "INR",
        savingsGoalPaise: 7_500_000,
        themeAccent: "violet",
        hideBalance: false,
        hiddenCategories: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      transactions: [
        {
          id: "duplicate-id",
          type: "expense",
          title: "One",
          amountPaise: 100,
          category: "Food",
          date: "2026-01-01",
          createdAt: "2026-01-01T12:00:00.000Z",
        },
        {
          id: "duplicate-id",
          type: "expense",
          title: "Two",
          amountPaise: 200,
          category: "Food",
          date: "2026-01-02",
          createdAt: "2026-01-02T12:00:00.000Z",
        },
      ],
    };

    expect(backupBundleSchema.safeParse(duplicateBundle).success).toBe(false);
    expect(
      backupBundleSchema.safeParse({
        ...duplicateBundle,
        transactions: [duplicateBundle.transactions[0]],
      }).success
    ).toBe(true);
  });
});
