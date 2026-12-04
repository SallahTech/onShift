import type { Metadata, Viewport } from "next";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./globals.css";
import { InlineScript } from "@/components/InlineScript";
import { RegisterSW } from "@/components/RegisterSW";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: "RotaSnap: your rota in your calendar",
  description: "Take a photo of your work rota, tap your name, and your shifts appear in your phone's calendar.",
  applicationName: "RotaSnap",
  appleWebApp: { capable: true, title: "RotaSnap", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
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
