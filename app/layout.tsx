import type { Metadata, Viewport } from "next";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./globals.css";
import { InlineScript } from "@/components/InlineScript";
import { RegisterSW } from "@/components/RegisterSW";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  // Link previews in WhatsApp, Facebook, LinkedIn, iMessage and X. The image
  // comes from app/opengraph-image.png, which Next picks up on its own.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_GB",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  applicationName: "RotaSnap",
  appleWebApp: { capable: true, title: "RotaSnap", statusBarStyle: "default" },
  // Search results show the site icon too. Google wants a square image at a
  // multiple of 48px, so the ICO (48px inside) and the 192px PNG come first,
  // with the SVG for browsers that prefer it.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f3f5" },
    { media: "(prefers-color-scheme: dark)", color: "#13171f" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The boot script sets data-theme before React hydrates, so the attribute
    // on <html> legitimately differs from what the server rendered.
    <html lang="en" suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_BOOT_SCRIPT} />
      </head>
      {/* Browser extensions (e.g. Grammarly) add data-* attributes to <body>
          before React hydrates. This only silences attribute mismatches on
          <body> itself, not on its children. */}
      <body suppressHydrationWarning>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
