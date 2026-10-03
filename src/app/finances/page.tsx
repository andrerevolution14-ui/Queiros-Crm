import { AppViewOrchestrator } from "@/components/layout/app-view-orchestrator";

export const metadata = {
  title: "Lucro & Transações | Centenário Real Estate CRM",
  description: "Controlo executivo de lucro por deal, negócio e análise temporal",
};

export default function FinancesPage() {
  return <AppViewOrchestrator initialTab="finances" />;
}
