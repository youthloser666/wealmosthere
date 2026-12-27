import type { Metadata } from "next";
import { InvitationView } from "@/components/invitation/InvitationView";
import {
  loadInvitationData,
  lookupGuestDisplayName,
} from "@/lib/invitation-data";
import { normalizePublicBaseUrl } from "@/lib/whatsapp-share";
import {
  buildInvitationTitle,
  INVITATION_BASE_TITLE,
  INVITATION_META_DESCRIPTION,
} from "@/lib/invitation-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const guestName = await lookupGuestDisplayName(token);
  const baseUrl = normalizePublicBaseUrl(
    process.env.PUBLIC_INVITE_BASE_URL ??
      process.env.NEXT_PUBLIC_APP_URL ??
      process.env.VERCEL_PROJECT_PRODUCTION_URL ??
      process.env.VERCEL_URL ??
      "http://localhost:3000"
  );
  const pageUrl = `${baseUrl}/i/${token}`;
  const ogImageUrl = `${baseUrl}/images/og-preview.jpg`;
  const title = buildInvitationTitle(guestName);
  const description = INVITATION_META_DESCRIPTION;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: pageUrl,
      siteName: INVITATION_BASE_TITLE,
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PersonalizedInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const data = await loadInvitationData(token);

  return (
    <div className="mx-auto h-full w-full max-w-[430px] overflow-hidden bg-[#070807] shadow-[0_0_80px_rgba(0,0,0,0.9)]">
      <InvitationView
        guest={data.guest}
        token={data.token}
        tokenInvalid={data.tokenInvalid}
        initialPhotos={data.initialPhotos}
        initialWishes={data.initialWishes}
      />
    </div>
  );
}
