import { CATEGORY_META } from "@/lib/categories";
import type {
  CategoryBreakdownItem,
  ExpenseCategory,
  SavingInsight,
  Transaction,
  TransactionWithBalance,
} from "@/types/vault";

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  // Nudge by a magnitude-aware EPSILON so values such as 1.005 round to
  // 101 paise instead of being truncated by binary floating-point
  // representation.
  const nudge =
    Math.sign(rupees) * Number.EPSILON * Math.max(1, Math.abs(rupees));
  return Math.round((rupees + nudge) * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export function sortTransactionsDesc<T extends Transaction>(
  transactions: T[]
): T[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function sortTransactionsAsc<T extends Transaction>(
  transactions: T[]
): T[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function getYearMonth(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getPreviousYearMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  if (!year || !month) return yearMonth;
  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, "0")}`;
}

export function isInMonth(dateStr: string, yearMonth: string): boolean {
  return getYearMonth(dateStr) === yearMonth;
}

export function computeRunningBalances(
  transactions: Transaction[],
  initialSavingsPaise: number
): TransactionWithBalance[] {
  const chronological = sortTransactionsAsc(transactions);

  let balancePaise = Math.round(initialSavingsPaise);
  const withBalance = chronological.map((tx) => {
    balancePaise =
      tx.type === "income"
        ? balancePaise + tx.amountPaise
        : balancePaise - tx.amountPaise;

    return {
      ...tx,
      runningBalancePaise: balancePaise,
      runningBalance: paiseToRupees(balancePaise),
    };
  });

  return withBalance.reverse();
}

export interface FinancialMetrics {
  initialSavingsPaise: number;
  initialSavings: number;
  availableBalancePaise: number;
  totalSavings: number; // Alias for available balance in INR
  totalAddedAllTimePaise: number;
  totalAddedAllTime: number;
  totalSpentAllTimePaise: number;
  totalSpentAllTime: number;
  monthlyAddedPaise: number;
  monthlyAdded: number;
  monthlyExpensesPaise: number;
  monthlyExpenses: number;
  monthlySavedPaise: number;
  monthlySaved: number;
  monthlySavingsRate: number;
  prevMonthlyAddedPaise: number;
  prevMonthlyAdded: number;
  prevMonthlyExpensesPaise: number;
  prevMonthlyExpenses: number;
  prevMonthlySavedPaise: number;
  prevMonthlySaved: number;
  expenseChangePct: number;
  categoryBreakdown: CategoryBreakdownItem[];
  monthlyComparisonSeries: Array<{
    period: string;
    added: number;
    spent: number;
    saved: number;
  }>;
  insights: SavingInsight[];
}

export function computeFinancialMetrics(
  transactions: Transaction[],
  referenceDate: string,
  initialSavingsPaise: number
): FinancialMetrics {
  const currentMonth = getYearMonth(referenceDate);
  const previousMonth = getPreviousYearMonth(currentMonth);

  let totalAddedAllTimePaise = 0;
  let totalSpentAllTimePaise = 0;
  let monthlyAddedPaise = 0;
  let monthlyExpensesPaise = 0;
  let prevMonthlyAddedPaise = 0;
  let prevMonthlyExpensesPaise = 0;

  const categoryTotalsPaise: Partial<Record<ExpenseCategory, number>> = {};

  for (const tx of transactions) {
    const amountPaise = Math.round(tx.amountPaise);
    if (tx.type === "income") {
      totalAddedAllTimePaise += amountPaise;
      if (isInMonth(tx.date, currentMonth)) {
        monthlyAddedPaise += amountPaise;
      } else if (isInMonth(tx.date, previousMonth)) {
        prevMonthlyAddedPaise += amountPaise;
      }
    } else {
      totalSpentAllTimePaise += amountPaise;
      if (isInMonth(tx.date, currentMonth)) {
        monthlyExpensesPaise += amountPaise;
        const cat = tx.category as ExpenseCategory;
        categoryTotalsPaise[cat] =
          (categoryTotalsPaise[cat] ?? 0) + amountPaise;
      } else if (isInMonth(tx.date, previousMonth)) {
        prevMonthlyExpensesPaise += amountPaise;
      }
    }
  }

  const availableBalancePaise =
    Math.round(initialSavingsPaise) +
    totalAddedAllTimePaise -
    totalSpentAllTimePaise;

  const monthlySavedPaise = monthlyAddedPaise - monthlyExpensesPaise;
  const prevMonthlySavedPaise = prevMonthlyAddedPaise - prevMonthlyExpensesPaise;

  const monthlySavingsRate =
    monthlyAddedPaise > 0
      ? Math.max(0, Math.round((monthlySavedPaise / monthlyAddedPaise) * 100))
      : 0;

  const expenseChangePct =
    prevMonthlyExpensesPaise > 0
      ? Math.round(
          ((monthlyExpensesPaise - prevMonthlyExpensesPaise) /
            prevMonthlyExpensesPaise) *
            100
        )
      : 0;

  const categoryBreakdown: CategoryBreakdownItem[] = (
    Object.entries(categoryTotalsPaise) as Array<[ExpenseCategory, number]>
  )
    .filter(([, amtPaise]) => amtPaise > 0)
    .map(([category, amountPaise]) => ({
      category,
      amountPaise,
      amount: paiseToRupees(amountPaise),
      percentage:
        monthlyExpensesPaise > 0
          ? Number(((amountPaise / monthlyExpensesPaise) * 100).toFixed(1))
          : 0,
      color: CATEGORY_META[category]?.chartColor ?? "#94a3b8",
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise);

  const monthlyComparisonSeries = [
    {
      period: "Last Month",
      added: paiseToRupees(prevMonthlyAddedPaise),
      spent: paiseToRupees(prevMonthlyExpensesPaise),
      saved: paiseToRupees(Math.max(0, prevMonthlySavedPaise)),
    },
    {
      period: "This Month",
      added: paiseToRupees(monthlyAddedPaise),
      spent: paiseToRupees(monthlyExpensesPaise),
      saved: paiseToRupees(Math.max(0, monthlySavedPaise)),
    },
  ];

  const insights: SavingInsight[] = [];

  if (categoryBreakdown.length > 0) {
    const top = categoryBreakdown[0];
    insights.push({
      id: "top-category",
      title: `You spent the most on ${top.category} this month.`,
      detail: `${Math.round(top.percentage)}% of your monthly expenses went toward ${top.category}.`,
      tone: "neutral",
    });
  }

  if (monthlyAddedPaise > 0) {
    insights.push({
      id: "savings-rate",
      title: `You saved ${monthlySavingsRate}% of the money you added this month.`,
      detail:
        monthlySavingsRate >= 50
          ? "Strong momentum — well above a balanced 30% savings benchmark."
          : monthlySavedPaise < 0
            ? "Your monthly expenses exceeded this month's additions."
            : "Steady progress — trimming discretionary spend can lift this further.",
      tone:
        monthlySavingsRate >= 35
          ? "positive"
          : monthlySavedPaise < 0
            ? "attention"
            : "neutral",
    });
  } else if (monthlyExpensesPaise > 0) {
    insights.push({
      id: "no-monthly-income",
      title: "You have logged expenses without money added this month.",
      detail: "Add any income or deposits to track your monthly savings rate.",
      tone: "neutral",
    });
  }

  if (prevMonthlyExpensesPaise > 0) {
    if (expenseChangePct < 0) {
      insights.push({
        id: "expense-trend",
        title: `Your expenses decreased by ${Math.abs(expenseChangePct)}% compared to last month.`,
        detail: "Keeping recurring and lifestyle costs disciplined is paying off.",
        tone: "positive",
      });
    } else if (expenseChangePct > 0) {
      insights.push({
        id: "expense-trend",
        title: `Your expenses increased by ${expenseChangePct}% compared to last month.`,
        detail: "Review recent items to stay aligned with your savings goal.",
        tone: "attention",
      });
    } else {
      insights.push({
        id: "expense-trend",
        title: "Your monthly spending is steady compared to last month.",
        detail: "Consistent outflows make your savings trajectory predictable.",
        tone: "neutral",
      });
    }
  }

  return {
    initialSavingsPaise: Math.round(initialSavingsPaise),
    initialSavings: paiseToRupees(initialSavingsPaise),
    availableBalancePaise,
    totalSavings: paiseToRupees(availableBalancePaise),
    totalAddedAllTimePaise,
    totalAddedAllTime: paiseToRupees(totalAddedAllTimePaise),
    totalSpentAllTimePaise,
    totalSpentAllTime: paiseToRupees(totalSpentAllTimePaise),
    monthlyAddedPaise,
    monthlyAdded: paiseToRupees(monthlyAddedPaise),
    monthlyExpensesPaise,
    monthlyExpenses: paiseToRupees(monthlyExpensesPaise),
    monthlySavedPaise,
    monthlySaved: paiseToRupees(monthlySavedPaise),
    monthlySavingsRate,
    prevMonthlyAddedPaise,
    prevMonthlyAdded: paiseToRupees(prevMonthlyAddedPaise),
    prevMonthlyExpensesPaise,
    prevMonthlyExpenses: paiseToRupees(prevMonthlyExpensesPaise),
    prevMonthlySavedPaise,
    prevMonthlySaved: paiseToRupees(prevMonthlySavedPaise),
    expenseChangePct,
    categoryBreakdown,
    monthlyComparisonSeries,
    insights,
  };
}
