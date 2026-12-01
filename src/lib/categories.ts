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
    chartColor: "#8b5cf6", // Electric Violet
    badgeBg: "bg-violet-500/12",
    badgeText: "text-violet-300",
    badgeBorder: "border-violet-400/20",
  },
  Transport: {
    name: "Transport",
    icon: Car,
    chartColor: "#22d3ee", // Soft Cyan
    badgeBg: "bg-cyan-500/12",
    badgeText: "text-cyan-300",
    badgeBorder: "border-cyan-400/20",
  },
  Shopping: {
    name: "Shopping",
    icon: ShoppingBag,
    chartColor: "#a78bfa", // Soft Lavender
    badgeBg: "bg-purple-500/12",
    badgeText: "text-purple-300",
    badgeBorder: "border-purple-400/20",
  },
  Bills: {
    name: "Bills",
    icon: Receipt,
    chartColor: "#38bdf8", // Sky Blue
    badgeBg: "bg-sky-500/12",
    badgeText: "text-sky-300",
    badgeBorder: "border-sky-400/20",
  },
  Entertainment: {
    name: "Entertainment",
    icon: Film,
    chartColor: "#34d399", // Subtle Emerald
    badgeBg: "bg-emerald-500/12",
    badgeText: "text-emerald-300",
    badgeBorder: "border-emerald-400/20",
  },
  Health: {
    name: "Health",
    icon: HeartPulse,
    chartColor: "#2dd4bf", // Teal
    badgeBg: "bg-teal-500/12",
    badgeText: "text-teal-300",
    badgeBorder: "border-teal-400/20",
  },
  Education: {
    name: "Education",
    icon: GraduationCap,
    chartColor: "#60a5fa", // Soft Blue
    badgeBg: "bg-blue-500/12",
    badgeText: "text-blue-300",
    badgeBorder: "border-blue-400/20",
  },
  Other: {
    name: "Other",
    icon: Sparkles,
    chartColor: "#94a3b8", // Cool Slate
    badgeBg: "bg-slate-400/12",
    badgeText: "text-slate-300",
    badgeBorder: "border-slate-400/20",
  },
};

export const INCOME_META = {
  label: "Money Added",
  icon: ArrowDownLeft,
  badgeBg: "bg-emerald-500/14",
  badgeText: "text-emerald-300",
  badgeBorder: "border-emerald-400/25",
};
