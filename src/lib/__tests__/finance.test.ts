import { describe, expect, it } from "vitest";
import {
  computeFinancialMetrics,
  computeRunningBalances,
  getPreviousYearMonth,
  rupeesToPaise,
  sortTransactionsDesc,
} from "@/lib/calculations/finance";
import type { Transaction } from "@/types/vault";

let sequence = 0;

function makeTransaction(
  input: Pick<Transaction, "type" | "date" | "amountPaise"> &
    Partial<Omit<Transaction, "type" | "date" | "amountPaise">>
): Transaction {
  sequence += 1;
  const amountPaise = input.amountPaise;
  return {
    id: input.id ?? `tx-test-${sequence}`,
    userId: input.userId ?? "user-test",
    type: input.type,
    title: input.title ?? `Transaction ${sequence}`,
    amount: amountPaise / 100,
    amountPaise,
    category:
      input.category ?? (input.type === "income" ? "Income" : "Food"),
    date: input.date,
    createdAt: input.createdAt ?? `${input.date}T12:00:00.000Z`,
    note: input.note,
    source: input.source,
  };
}

describe("money conversion", () => {
  it("converts rupees to integer paise without binary rounding drift", () => {
    expect(rupeesToPaise(0)).toBe(0);
    expect(rupeesToPaise(0.29)).toBe(29);
    expect(rupeesToPaise(10.99)).toBe(1099);
    expect(rupeesToPaise(1234.56)).toBe(123456);
    expect(rupeesToPaise(1.005)).toBe(101);
    expect(rupeesToPaise(Number.NaN)).toBe(0);
  });
});

describe("getPreviousYearMonth", () => {
  it("handles January to December boundaries", () => {
    expect(getPreviousYearMonth("2026-01")).toBe("2025-12");
    expect(getPreviousYearMonth("2026-12")).toBe("2026-11");
    expect(getPreviousYearMonth("2025-03")).toBe("2025-02");
  });
});

describe("computeFinancialMetrics", () => {
  const transactions = [
    makeTransaction({
      type: "income",
      date: "2025-12-20",
      amountPaise: 50_000,
      source: "Salary",
    }),
    makeTransaction({
      type: "expense",
      date: "2025-12-28",
      amountPaise: 10_000,
      category: "Bills",
    }),
    makeTransaction({
      type: "income",
      date: "2026-01-02",
      amountPaise: 100_000,
    }),
    makeTransaction({
      type: "expense",
      date: "2026-01-10",
      amountPaise: 30_000,
      category: "Food",
    }),
    makeTransaction({
      type: "expense",
      date: "2026-01-31",
      amountPaise: 20_000,
      category: "Bills",
    }),
  ];

  const metrics = computeFinancialMetrics(
    transactions,
    "2026-01-15",
    200_000
  );

  it("calculates the available balance from initial savings and all activity", () => {
    expect(metrics.initialSavingsPaise).toBe(200_000);
    expect(metrics.totalAddedAllTimePaise).toBe(150_000);
    expect(metrics.totalSpentAllTimePaise).toBe(60_000);
    expect(metrics.availableBalancePaise).toBe(290_000);
    expect(metrics.totalSavings).toBe(2900);
  });

  it("scopes monthly metrics to the calendar month, not a rolling cycle", () => {
    expect(metrics.monthlyAddedPaise).toBe(100_000);
    expect(metrics.monthlyExpensesPaise).toBe(50_000);
    expect(metrics.monthlySavedPaise).toBe(50_000);
    expect(metrics.monthlySavingsRate).toBe(50);
    expect(metrics.prevMonthlyAddedPaise).toBe(50_000);
    expect(metrics.prevMonthlyExpensesPaise).toBe(10_000);
    expect(metrics.expenseChangePct).toBe(400);
  });

  it("builds category percentages from monthly expenses only", () => {
    expect(metrics.categoryBreakdown).toEqual([
      expect.objectContaining({
        category: "Food",
        amountPaise: 30_000,
        percentage: 60,
      }),
      expect.objectContaining({
        category: "Bills",
        amountPaise: 20_000,
        percentage: 40,
      }),
    ]);
  });

  it("produces a last-month versus this-month comparison series", () => {
    expect(metrics.monthlyComparisonSeries).toEqual([
      { period: "Last Month", added: 500, spent: 100, saved: 400 },
      { period: "This Month", added: 1000, spent: 500, saved: 500 },
    ]);
  });

  it("keeps month boundaries correct on the first day of a year", () => {
    const boundary = computeFinancialMetrics(
      [
        makeTransaction({
          type: "income",
          date: "2025-12-31",
          amountPaise: 12_345,
        }),
        makeTransaction({
          type: "expense",
          date: "2026-01-01",
          amountPaise: 2_345,
          category: "Other",
        }),
      ],
      "2026-01-01",
      0
    );

    expect(boundary.monthlyAddedPaise).toBe(0);
    expect(boundary.monthlyExpensesPaise).toBe(2_345);
    expect(boundary.prevMonthlyAddedPaise).toBe(12_345);
    expect(boundary.prevMonthlyExpensesPaise).toBe(0);
  });

  it("handles an empty ledger without dividing by zero", () => {
    const empty = computeFinancialMetrics([], "2026-02-10", 0);
    expect(empty.availableBalancePaise).toBe(0);
    expect(empty.monthlySavingsRate).toBe(0);
    expect(empty.categoryBreakdown).toEqual([]);
    expect(empty.insights).toEqual([]);
  });
});

describe("running balances and ordering", () => {
  it("applies transactions chronologically and returns newest first", () => {
    const result = computeRunningBalances(
      [
        makeTransaction({
          type: "expense",
          date: "2026-01-02",
          amountPaise: 1_000,
        }),
        makeTransaction({
          type: "income",
          date: "2026-01-01",
          amountPaise: 5_000,
        }),
      ],
      100_000
    );

    expect(result.map((tx) => tx.date)).toEqual(["2026-01-02", "2026-01-01"]);
    expect(result[0].runningBalancePaise).toBe(104_000);
    expect(result[1].runningBalancePaise).toBe(105_000);
  });

  it("sorts same-day entries by creation time descending", () => {
    const sorted = sortTransactionsDesc([
      makeTransaction({
        type: "expense",
        date: "2026-01-05",
        amountPaise: 100,
        createdAt: "2026-01-05T09:00:00.000Z",
      }),
      makeTransaction({
        type: "expense",
        date: "2026-01-05",
        amountPaise: 200,
        createdAt: "2026-01-05T18:00:00.000Z",
      }),
    ]);

    expect(sorted[0].amountPaise).toBe(200);
    expect(sorted[1].amountPaise).toBe(100);
  });
});
