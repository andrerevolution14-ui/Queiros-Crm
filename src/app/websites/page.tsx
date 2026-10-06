import { AppViewOrchestrator } from "@/components/layout/app-view-orchestrator";

export const metadata = {
  title: "Websites & Portais | Centenário Real Estate CRM",
  description: "Gestão centralizada de sites, plataformas e presenças web de todos os negócios",
};

export default function WebsitesPage() {
  return <AppViewOrchestrator initialTab="websites" />;
}
