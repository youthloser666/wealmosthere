import "@fontsource-variable/inter-tight";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import { WeddingHubView } from "@/components/hub/WeddingHubView";
import { loadInvitationData } from "@/lib/invitation-data";

export const dynamic = "force-dynamic";

export default async function PublicWeddingHubPage() {
  const data = await loadInvitationData();

  return (
    <WeddingHubView
      initialPhotos={data.initialPhotos}
      initialWishes={data.initialWishes}
    />
  );
}
