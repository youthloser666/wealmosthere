import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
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

export const metadata: Metadata = {
  title: "Nisa & Reyfaldi — The Wedding",
  description:
    "Undangan Pernikahan Nisa Lutfita Sari & M. Reyfaldi Virgiawan • Minggu, 17 Januari 2027 • Joglo Nokerto, Magelang.",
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
