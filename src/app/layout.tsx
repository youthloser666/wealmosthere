import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import { normalizePublicBaseUrl } from "@/lib/whatsapp-share";
import {
  INVITATION_BASE_TITLE,
  INVITATION_META_DESCRIPTION,
} from "@/lib/invitation-metadata";
import "./globals.css";

const century = localFont({
  src: [
    { path: "../../public/fonts/Century751 No2 BT Roman.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Century751 No2 BT Italic.ttf", weight: "400", style: "italic" },
    { path: "../../public/fonts/Century751 No2 BT Bold.ttf", weight: "700", style: "normal" },
    { path: "../../public/fonts/Century751 No2 BT Bold Italic.ttf", weight: "700", style: "italic" },
  ],
  variable: "--font-century",
  display: "swap",
  adjustFontFallback: false,
});

const waltus = localFont({
  src: [{ path: "../../public/fonts/Waltus.ttf", weight: "400", style: "normal" }],
  variable: "--font-waltus",
  display: "swap",
  adjustFontFallback: false,
});

const tiranti = localFont({
  src: [{ path: "../../public/fonts/TirantiSolidLETPlain.ttf", weight: "400", style: "normal" }],
  variable: "--font-tiranti",
  display: "swap",
  adjustFontFallback: false,
});

const SITE_BASE_URL = normalizePublicBaseUrl(
  process.env.PUBLIC_INVITE_BASE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_URL ??
    "http://localhost:3000"
);

const OG_IMAGE_URL = `${SITE_BASE_URL}/images/og-preview.jpg`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_BASE_URL),
  title: INVITATION_BASE_TITLE,
  description: INVITATION_META_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_BASE_URL,
    siteName: INVITATION_BASE_TITLE,
    title: INVITATION_BASE_TITLE,
    description: INVITATION_META_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_URL,
        secureUrl: OG_IMAGE_URL,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: INVITATION_BASE_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: INVITATION_BASE_TITLE,
    description: INVITATION_META_DESCRIPTION,
    images: [OG_IMAGE_URL],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#070807",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${century.variable} ${waltus.variable} ${tiranti.variable}`}
    >
      <body className="h-full overflow-hidden bg-[#070807] text-[#f4f1ea] antialiased">
        <div className="mx-auto h-full w-full max-w-[430px] overflow-hidden bg-[#070807] shadow-[0_0_80px_rgba(0,0,0,0.9)]">
          {children}
        </div>
        <Toaster />
      </body>
    </html>
  );
}
