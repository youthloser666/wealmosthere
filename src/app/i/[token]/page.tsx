import type { Metadata } from "next";
import { InvitationView } from "@/components/invitation/InvitationView";
import {
  loadInvitationData,
  lookupGuestDisplayName,
} from "@/lib/invitation-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const guestName = await lookupGuestDisplayName(token);
  const title = guestName
    ? `Undangan Pernikahan Nisa & Reyfaldi — Khusus untuk ${guestName}`
    : "Nisa & Reyfaldi — The Wedding";
  const description =
    "Minggu, 17 Januari 2027 • Joglo Nokerto, Magelang. Buka undangan pribadi untuk melihat jadwal acara, peta lokasi, dan konfirmasi RSVP.";

  return {
    title,
    description,
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: "Nisa & Reyfaldi — The Wedding",
      title,
      description,
      images: [
        {
          url: "/images/og-preview.jpg",
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: "Undangan Pernikahan Nisa & Reyfaldi",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/images/og-preview.jpg"],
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
    <InvitationView
      guest={data.guest}
      token={data.token}
      tokenInvalid={data.tokenInvalid}
      initialPhotos={data.initialPhotos}
      initialWishes={data.initialWishes}
    />
  );
}
