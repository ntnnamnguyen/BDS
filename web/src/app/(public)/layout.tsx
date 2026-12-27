import type { Metadata } from "next";

import { ThemeProvider } from "next-themes";
import { Header } from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import { Toaster } from "@/components/ui/sonner";
import { absoluteUrl, siteConfig } from "@/config/site";
import { PUBLIC_NAVIGATION_ITEMS } from "@/config/navigation";
import { Analytics } from "@/components/analytics/Analytics";
import { CompareTrayBar } from "@/features/projects/components/CompareTrayBar";
import { CompareTrayProvider } from "@/features/projects/components/CompareTrayContext";
import {
  createGlobalSiteGraphSchema,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { STATIC_OG_IMAGE_PATH } from "@/lib/seo/social-image";
import { getPublicSiteContact } from "@/server/site/contact-settings.service";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: {
    default: `Hồ sơ pháp lý & Công cụ Chung cư Hà Nội | ${siteConfig.name}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    title: `Hồ sơ pháp lý & Công cụ Chung cư Hà Nội | ${siteConfig.name}`,
    description: siteConfig.description,
    url: absoluteUrl("/"),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: "website",
    images: [
      {
        url: absoluteUrl(STATIC_OG_IMAGE_PATH),
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} — Hồ sơ pháp lý & công cụ chung cư Hà Nội`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Hồ sơ pháp lý & Công cụ Chung cư Hà Nội | ${siteConfig.name}`,
    description: siteConfig.description,
    images: [absoluteUrl(STATIC_OG_IMAGE_PATH)],
  },
  robots: { index: true, follow: true },
};

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteContact = await getPublicSiteContact();
  const siteGraphSchema = createGlobalSiteGraphSchema(siteContact);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <CompareTrayProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(siteGraphSchema),
          }}
        />
        <div className="flex min-h-screen flex-col bg-tlc-canvas text-tlc-ink">
          <a
            href="#main-content"
            className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-[4px] bg-tlc-pine px-4 py-3 text-sm font-medium text-tlc-pine-on transition-transform focus:translate-y-0"
          >
            Bỏ qua điều hướng
          </a>
          <Header data={PUBLIC_NAVIGATION_ITEMS} />
          <div id="main-content" tabIndex={-1} className="flex-1">
            {children}
          </div>
          <Footer contact={siteContact} />
          <CompareTrayBar />
          <Analytics />
          <Toaster
            position="top-right"
            richColors={false}
            toastOptions={{
              unstyled: false,
              classNames: {
                toast:
                  "group !rounded-[4px] !border !border-tlc-border !bg-tlc-elevated !p-4 !text-tlc-ink !shadow-sm",
                title: "font-heading text-sm font-medium !text-tlc-ink",
                description: "mt-0.5 text-xs !text-tlc-muted",
                actionButton:
                  "rounded-[4px] !bg-tlc-pine !text-tlc-pine-on",
                cancelButton:
                  "rounded-[4px] !bg-tlc-surface !text-tlc-ink",
                success: "!border-tlc-pine-border",
                error: "!border-tlc-risk-border",
              },
            }}
          />
        </div>
      </CompareTrayProvider>
    </ThemeProvider>
  );
}
