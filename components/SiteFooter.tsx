import { GUIDES } from "@/lib/guides";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav aria-label="Guides">
        <a href="/guides">Guides</a>
        {GUIDES.map((g) => (
          <a key={g.slug} href={`/guides/${g.slug}`}>
            {g.short}
          </a>
        ))}
      </nav>
      <p>
        Made by <strong>SallahTech</strong>
        <span aria-hidden> · </span>
        <a href="/privacy">Privacy</a>
      </p>
    </footer>
  );
}
