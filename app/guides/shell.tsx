import type { ReactNode } from "react";
import { Wordmark } from "@/components/glyphs";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { Uploader } from "@/components/Uploader";

/* The frame shared by the guides list and each guide. */
export function GuideShell({ children }: { children: ReactNode }) {
  return (
    <main className="page page-guide">
      <header className="topbar">
        <a href="/" aria-label="RotaSnap home">
          <Wordmark />
        </a>
        <ThemeSwitch />
      </header>
      <div className="page-scroll">
        {children}
        <SiteFooter />
      </div>
    </main>
  );
}

/* Ends every guide: the reader can try it right here, without going back to the home page. */
export function TryIt() {
  return (
    <section className="guide-cta" aria-labelledby="try-it">
      <h2 id="try-it" className="h2">
        Try it with your rota
      </h2>
      <p className="muted">Free, with no account. Takes about a minute.</p>
      <div style={{ marginTop: "1.25rem" }}>
        <Uploader />
      </div>
    </section>
  );
}

export function formatDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
