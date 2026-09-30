import { AppViewOrchestrator } from "@/components/layout/app-view-orchestrator";

export default async function BusinessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolved = await params;
  const id = decodeURIComponent(resolved.id);
  return <AppViewOrchestrator initialTab="business" initialBizId={id} />;
}
