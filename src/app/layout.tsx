import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import "./meza.css";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: "MEZA — open kitchen, Nairobi",
  description: "A restaurant site built round a table: a menu you turn like a lazy Susan, a table you set yourself by tapping dishes, the drinks list and reservations. Sample site by KINGCORTEX AI Systems.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#2b1410" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
