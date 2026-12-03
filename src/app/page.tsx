import { InvitationView } from "@/components/invitation/InvitationView";
import { loadInvitationData } from "@/lib/invitation-data";

export const dynamic = "force-dynamic";

export default async function PublicInvitationPage() {
  const data = await loadInvitationData();

  return (
    <InvitationView
      guest={data.guest}
      token={data.token}
      tokenInvalid={data.tokenInvalid}
      initialPhotos={data.initialPhotos}
      initialWishes={data.initialWishes}
    />
  );
}
