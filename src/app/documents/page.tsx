import { AppViewOrchestrator } from "@/components/layout/app-view-orchestrator";

export const metadata = {
  title: "Documentos | Centenário Real Estate CRM",
  description: "Arquivo seguro de relatórios operacionais com cópia no Google Drive",
};

export default function DocumentsPage() {
  return <AppViewOrchestrator initialTab="documents" />;
}

