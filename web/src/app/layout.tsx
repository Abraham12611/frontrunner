import type { Metadata, Viewport } from "next";
import { Bungee, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { TopBar } from "@/components/TopBar";

const bungee = Bungee({ weight: "400", subsets: ["latin"], variable: "--font-bungee" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jbm = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbm" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://frontrunner-blitz.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Frontrunner · Blind trading duels on MagicBlock",
  description: "Draft three leveraged crypto bets in secret, then battle for five minutes with free, instant moves. Private picks, VRF boards and a crank-driven clock on a MagicBlock Ephemeral Rollup.",
  openGraph: { title: "Frontrunner", description: "Five-minute blind trading duels. Nobody can frontrun your picks.", images: ["/art/og.webp"] },
  twitter: { card: "summary_large_image", images: ["/art/og.webp"] },
  icons: { icon: "/favicon.png", apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#0b0618" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bungee.variable} ${inter.variable} ${jbm.variable}`}>
      <body>
        <TopBar />
        {children}
      </body>
    </html>
  );
}
