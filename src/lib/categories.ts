import {
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Film,
  HeartPulse,
  GraduationCap,
  Sparkles,
  ArrowDownLeft,
  type LucideIcon,
} from "lucide-react";
import type { ExpenseCategory } from "@/types/vault";

export interface CategoryMeta {
  name: ExpenseCategory;
  icon: LucideIcon;
  chartColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

export const ALL_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Health",
  "Education",
  "Other",
];

export const CORE_DASHBOARD_CATEGORIES: ExpenseCategory[] = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Other",
];

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  Food: {
    name: "Food",
    icon: Utensils,
    chartColor: "#8b5cf6",
    badgeBg: "bg-lavender",
    badgeText: "text-lavender-ink",
    badgeBorder: "border-ink/15",
  },
  Transport: {
    name: "Transport",
    icon: Car,
    chartColor: "#0ea5e9",
    badgeBg: "bg-sky",
    badgeText: "text-sky-ink",
    badgeBorder: "border-ink/15",
  },
  Shopping: {
    name: "Shopping",
    icon: ShoppingBag,
    chartColor: "#ec4899",
    badgeBg: "bg-blush",
    badgeText: "text-blush-ink",
    badgeBorder: "border-ink/15",
  },
  Bills: {
    name: "Bills",
    icon: Receipt,
    chartColor: "#f59e0b",
    badgeBg: "bg-butter",
    badgeText: "text-butter-ink",
    badgeBorder: "border-ink/15",
  },
  Entertainment: {
    name: "Entertainment",
    icon: Film,
    chartColor: "#10b981",
    badgeBg: "bg-mint",
    badgeText: "text-mint-ink",
    badgeBorder: "border-ink/15",
  },
  Health: {
    name: "Health",
    icon: HeartPulse,
    chartColor: "#14b8a6",
    badgeBg: "bg-mint",
    badgeText: "text-mint-ink",
    badgeBorder: "border-ink/15",
  },
  Education: {
    name: "Education",
    icon: GraduationCap,
    chartColor: "#6366f1",
    badgeBg: "bg-sky",
    badgeText: "text-sky-ink",
    badgeBorder: "border-ink/15",
  },
  Other: {
    name: "Other",
    icon: Sparkles,
    chartColor: "#78716c",
    badgeBg: "bg-cream",
    badgeText: "text-ink-soft",
    badgeBorder: "border-ink/15",
  },
};

export const INCOME_META = {
  label: "Money Added",
  icon: ArrowDownLeft,
  badgeBg: "bg-mint",
  badgeText: "text-mint-ink",
  badgeBorder: "border-ink/15",
};
