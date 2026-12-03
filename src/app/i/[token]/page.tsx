import { InvitationView } from "@/components/invitation/InvitationView";
import { loadInvitationData } from "@/lib/invitation-data";

export const dynamic = "force-dynamic";

export default async function PersonalizedInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const data = await loadInvitationData(token);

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
