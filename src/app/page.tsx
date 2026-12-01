import { DashboardHeader } from "@/components/vault/dashboard-header";
import { MainSavingsCard } from "@/components/vault/main-savings-card";
import { QuickActions } from "@/components/vault/quick-actions";
import { MonthlyOverview } from "@/components/vault/monthly-overview";
import { SpendingDonut } from "@/components/vault/spending-donut";
import { RecentTransactions } from "@/components/vault/recent-transactions";
import { PageTransition } from "@/components/vault/page-transition";

export default function HomePage() {
  return (
    <PageTransition>
      <DashboardHeader />
      <MainSavingsCard />
      <QuickActions />
      <MonthlyOverview />
      <SpendingDonut />
      <RecentTransactions />
    </PageTransition>
  );
}
