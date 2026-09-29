import { PRECONFIGURED_BUSINESSES } from "@/lib/constants";
import { BusinessClientView } from "@/components/businesses/business-client-view";

export default async function BusinessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const rawId = resolvedParams.id;
  const id = decodeURIComponent(rawId);

  console.log("BusinessDetailPage received id:", id);

  const initialBusiness =
    PRECONFIGURED_BUSINESSES.find(
      (b) =>
        b.id === id ||
        b.id.toLowerCase() === id.toLowerCase() ||
        b.name.toLowerCase().includes(id.replace("biz-", "").toLowerCase()) ||
        id.toLowerCase().includes(b.id.toLowerCase())
    ) || null;

  console.log("initialBusiness:", initialBusiness?.name);

  return <BusinessClientView id={id} initialBusiness={initialBusiness} />;
}
