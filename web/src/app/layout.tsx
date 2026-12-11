import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";

import "@/app/globals.css";
import { siteConfig } from "@/config/site";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter", // tên biến thực để @theme inline map đúng
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-cormorant", // tên biến thực để @theme inline map đúng
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteConfig.metadataBase,
  applicationName: siteConfig.name,
  title: siteConfig.name,
  description: siteConfig.description,
  referrer: "origin-when-cross-origin",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cormorant.variable} min-h-screen font-sans antialiased`}
        // suppressHydrationWarning needed for next-themes to inject class without mismatch
      >
        {children}
      </body>
    </html>
  );
}
