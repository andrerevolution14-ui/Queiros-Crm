import { AppViewOrchestrator } from "@/components/layout/app-view-orchestrator";

export const metadata = {
  title: "Objetivos Trimestrais | Centenário Real Estate CRM",
  description: "Planeamento e acompanhamento de metas trimestrais por negócio",
};

export default function GoalsPage() {
  return <AppViewOrchestrator initialTab="goals" />;
}
