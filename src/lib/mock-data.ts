import { CATEGORY_META } from "@/lib/categories";
import { getDateDiffDays, shiftISODate } from "@/lib/utils";
import type {
  CategoryBreakdownItem,
  ExpenseCategory,
  SavingInsight,
  Transaction,
  TransactionWithBalance,
  VaultSettings,
} from "@/types/vault";

export const DEFAULT_REFERENCE_DATE = "2026-12-01";
export const INITIAL_OPENING_BALANCE = 8230;
export const DEFAULT_SAVINGS_GOAL = 75000;

export const DEFAULT_SETTINGS: VaultSettings = {
  currency: "INR",
  themeAccent: "violet",
  hideBalance: false,
  savingsGoal: DEFAULT_SAVINGS_GOAL,
  hiddenCategories: [],
};

export function createInitialTransactions(
  referenceDate: string = DEFAULT_REFERENCE_DATE
): Transaction[] {
  const d = (daysAgo: number) => shiftISODate(referenceDate, -daysAgo);

  return [
    // Current 30-day cycle ("This month")
    {
      id: "tx-101",
      type: "expense",
      title: "Starbucks",
      amount: 450,
      category: "Food",
      date: d(0),
      createdAt: `${d(0)}T18:40:00.000Z`,
      note: "Iced oat latte & croissant",
    },
    {
      id: "tx-102",
      type: "expense",
      title: "Uber",
      amount: 320,
      category: "Transport",
      date: d(0),
      createdAt: `${d(0)}T14:15:00.000Z`,
      note: "Indiranagar to Koramangala",
    },
    {
      id: "tx-103",
      type: "income",
      title: "Salary Deposit",
      amount: 28000,
      category: "Income",
      date: d(0),
      createdAt: `${d(0)}T09:00:00.000Z`,
      source: "Salary",
      note: "Monthly primary deposit",
    },
    {
      id: "tx-104",
      type: "expense",
      title: "Grocery shopping",
      amount: 1250,
      category: "Food",
      date: d(1),
      createdAt: `${d(1)}T19:20:00.000Z`,
      note: "Fresh produce & pantry staples",
    },
    {
      id: "tx-105",
      type: "expense",
      title: "Netflix",
      amount: 649,
      category: "Entertainment",
      date: d(2),
      createdAt: `${d(2)}T11:05:00.000Z`,
      note: "4K monthly subscription",
    },
    {
      id: "tx-106",
      type: "expense",
      title: "Electricity bill",
      amount: 1800,
      category: "Bills",
      date: d(3),
      createdAt: `${d(3)}T16:30:00.000Z`,
      note: "BESCOM monthly power bill",
    },
    {
      id: "tx-107",
      type: "income",
      title: "Cashback & Tax Refund",
      amount: 1500,
      category: "Income",
      date: d(4),
      createdAt: `${d(4)}T12:10:00.000Z`,
      source: "Refund",
    },
    {
      id: "tx-108",
      type: "expense",
      title: "Shopping",
      amount: 2400,
      category: "Shopping",
      date: d(5),
      createdAt: `${d(5)}T17:45:00.000Z`,
      note: "Uniqlo winter essentials",
    },
    {
      id: "tx-109",
      type: "expense",
      title: "Swiggy Dinner",
      amount: 680,
      category: "Food",
      date: d(6),
      createdAt: `${d(6)}T21:15:00.000Z`,
    },
    {
      id: "tx-110",
      type: "expense",
      title: "Metro & Auto Pass",
      amount: 950,
      category: "Transport",
      date: d(8),
      createdAt: `${d(8)}T09:35:00.000Z`,
    },
    {
      id: "tx-111",
      type: "income",
      title: "UI Design Freelance",
      amount: 12000,
      category: "Income",
      date: d(9),
      createdAt: `${d(9)}T15:00:00.000Z`,
      source: "Freelance",
      note: "Mobile app prototype sprint",
    },
    {
      id: "tx-112",
      type: "expense",
      title: "Fiber Broadband Bill",
      amount: 1199,
      category: "Bills",
      date: d(11),
      createdAt: `${d(11)}T10:20:00.000Z`,
    },
    {
      id: "tx-113",
      type: "expense",
      title: "Bookstore & Stationery",
      amount: 850,
      category: "Other",
      date: d(14),
      createdAt: `${d(14)}T18:05:00.000Z`,
    },
    {
      id: "tx-114",
      type: "expense",
      title: "Specialty Coffee & Bakery",
      amount: 1120,
      category: "Food",
      date: d(16),
      createdAt: `${d(16)}T10:45:00.000Z`,
    },
    {
      id: "tx-115",
      type: "expense",
      title: "Weekend Cinema",
      amount: 920,
      category: "Entertainment",
      date: d(19),
      createdAt: `${d(19)}T20:00:00.000Z`,
    },
    {
      id: "tx-116",
      type: "expense",
      title: "Running Socks & Gear",
      amount: 692,
      category: "Shopping",
      date: d(22),
      createdAt: `${d(22)}T13:15:00.000Z`,
    },

    // Previous 30-day cycle ("Last month") for comparison & history
    {
      id: "tx-201",
      type: "income",
      title: "Salary Deposit",
      amount: 36000,
      category: "Income",
      date: d(35),
      createdAt: `${d(35)}T09:00:00.000Z`,
      source: "Salary",
    },
    {
      id: "tx-202",
      type: "expense",
      title: "Utilities & Maintenance",
      amount: 6500,
      category: "Bills",
      date: d(38),
      createdAt: `${d(38)}T11:30:00.000Z`,
    },
    {
      id: "tx-203",
      type: "expense",
      title: "Monthly Groceries & Dining",
      amount: 4200,
      category: "Food",
      date: d(42),
      createdAt: `${d(42)}T19:00:00.000Z`,
    },
    {
      id: "tx-204",
      type: "expense",
      title: "Festive Apparel",
      amount: 3400,
      category: "Shopping",
      date: d(46),
      createdAt: `${d(46)}T16:20:00.000Z`,
    },
    {
      id: "tx-205",
      type: "expense",
      title: "Cab & Fuel",
      amount: 1500,
      category: "Transport",
      date: d(50),
      createdAt: `${d(50)}T08:50:00.000Z`,
    },
  ];
}

export function sortTransactionsDesc(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function computeRunningBalances(
  transactions: Transaction[],
  openingBalance: number = INITIAL_OPENING_BALANCE
): TransactionWithBalance[] {
  const chronological = [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt.localeCompare(b.createdAt);
  });

  let balance = openingBalance;
  const withBalance = chronological.map((tx) => {
    balance = tx.type === "income" ? balance + tx.amount : balance - tx.amount;
    return {
      ...tx,
      runningBalance: balance,
    };
  });

  return withBalance.reverse();
}

export function isCurrentCycle(dateStr: string, referenceDate: string): boolean {
  const diff = getDateDiffDays(dateStr, referenceDate);
  if (diff >= 0 && diff <= 29) return true;
  // Also include entries dated later within the same calendar month
  return diff < 0 && dateStr.slice(0, 7) === referenceDate.slice(0, 7);
}

export function isPreviousCycle(dateStr: string, referenceDate: string): boolean {
  const diff = getDateDiffDays(dateStr, referenceDate);
  return diff >= 30 && diff <= 59;
}

export interface VaultMetrics {
  totalSavings: number;
  totalAddedAllTime: number;
  totalSpentAllTime: number;
  monthlyAdded: number;
  monthlyExpenses: number;
  monthlySaved: number;
  monthlySavingsRate: number;
  prevMonthlyAdded: number;
  prevMonthlyExpenses: number;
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

export function computeVaultMetrics(
  transactions: Transaction[],
  referenceDate: string,
  openingBalance: number = INITIAL_OPENING_BALANCE
): VaultMetrics {
  let totalAddedAllTime = 0;
  let totalSpentAllTime = 0;
  let monthlyAdded = 0;
  let monthlyExpenses = 0;
  let prevMonthlyAdded = 0;
  let prevMonthlyExpenses = 0;

  const categoryTotals: Partial<Record<ExpenseCategory, number>> = {};

  for (const tx of transactions) {
    if (tx.type === "income") {
      totalAddedAllTime += tx.amount;
      if (isCurrentCycle(tx.date, referenceDate)) {
        monthlyAdded += tx.amount;
      } else if (isPreviousCycle(tx.date, referenceDate)) {
        prevMonthlyAdded += tx.amount;
      }
    } else {
      totalSpentAllTime += tx.amount;
      if (isCurrentCycle(tx.date, referenceDate)) {
        monthlyExpenses += tx.amount;
        const cat = tx.category as ExpenseCategory;
        categoryTotals[cat] = (categoryTotals[cat] ?? 0) + tx.amount;
      } else if (isPreviousCycle(tx.date, referenceDate)) {
        prevMonthlyExpenses += tx.amount;
      }
    }
  }

  const totalSavings = openingBalance + totalAddedAllTime - totalSpentAllTime;
  const monthlySaved = monthlyAdded - monthlyExpenses;
  const prevMonthlySaved = prevMonthlyAdded - prevMonthlyExpenses;
  const monthlySavingsRate =
    monthlyAdded > 0
      ? Math.max(0, Math.round((monthlySaved / monthlyAdded) * 100))
      : 0;

  const expenseChangePct =
    prevMonthlyExpenses > 0
      ? Math.round(
          ((monthlyExpenses - prevMonthlyExpenses) / prevMonthlyExpenses) * 100
        )
      : 0;

  const categoryBreakdown: CategoryBreakdownItem[] = (
    Object.entries(categoryTotals) as Array<[ExpenseCategory, number]>
  )
    .filter(([, amt]) => amt > 0)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage:
        monthlyExpenses > 0
          ? Number(((amount / monthlyExpenses) * 100).toFixed(1))
          : 0,
      color: CATEGORY_META[category]?.chartColor ?? "#94a3b8",
    }))
    .sort((a, b) => b.amount - a.amount);

  const monthlyComparisonSeries = [
    {
      period: "Last Month",
      added: prevMonthlyAdded,
      spent: prevMonthlyExpenses,
      saved: Math.max(0, prevMonthlySaved),
    },
    {
      period: "This Month",
      added: monthlyAdded,
      spent: monthlyExpenses,
      saved: Math.max(0, monthlySaved),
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

  if (monthlyAdded > 0) {
    insights.push({
      id: "savings-rate",
      title: `You saved ${monthlySavingsRate}% of the money you added this month.`,
      detail:
        monthlySavingsRate >= 50
          ? "Strong momentum — well above a balanced 30% savings benchmark."
          : "Steady progress — trimming discretionary spend can lift this further.",
      tone: monthlySavingsRate >= 35 ? "positive" : "neutral",
    });
  }

  if (prevMonthlyExpenses > 0) {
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
        detail: "Review recent discretionary items to stay aligned with your goal.",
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
    totalSavings,
    totalAddedAllTime,
    totalSpentAllTime,
    monthlyAdded,
    monthlyExpenses,
    monthlySaved,
    monthlySavingsRate,
    prevMonthlyAdded,
    prevMonthlyExpenses,
    prevMonthlySaved,
    expenseChangePct,
    categoryBreakdown,
    monthlyComparisonSeries,
    insights,
  };
}
