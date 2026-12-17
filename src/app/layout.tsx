import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css";

const serif = Noto_Serif_JP({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const sans = Noto_Sans_JP({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  // UI shows short name only; keep long phrases here for SEO / discoverability
  title: {
    default: "ポケットメモリアル | Pocket Memorial",
    template: "%s | ポケットメモリアル",
  },
  description:
    "スマホでお墓参り。ログイン不要。端末の中だけで完結する、静かなお墓参りのアプリ Pocket Memorial - Still Here。",
  keywords: [
    "スマホでお墓参り",
    "お墓参り",
    "ポケットメモリアル",
    "Pocket Memorial",
    "Still Here",
    "オンラインお墓参り",
  ],
  applicationName: "ポケットメモリアル",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ポケットメモリアル",
  },
  formatDetection: {
    telephone: false,
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon-192.svg",
    apple: "/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f5f0",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${serif.variable} ${sans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg font-sans text-ink">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
