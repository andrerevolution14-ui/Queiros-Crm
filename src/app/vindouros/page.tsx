import { AppViewOrchestrator } from "@/components/layout/app-view-orchestrator";

export const metadata = {
  title: "Lucros Vindouros | Centenário Real Estate CRM",
  description: "Espaço de manifestação e visualização executiva de lucros futuros",
};

export default function VindourosPage() {
  return <AppViewOrchestrator initialTab="vindouros" />;
}
