import type { Metadata } from "next";
import { GuideShell } from "./guides/shell";
import { Uploader } from "@/components/Uploader";

export const metadata: Metadata = {
  title: "This rota link doesn't work | RotaSnap",
  robots: { index: false },
};

/*
  Mostly reached from an old or mistyped team link, so it speaks to that case:
  ask for a new link, or start again with a photo of the rota.
*/
export default function NotFound() {
  return (
    <GuideShell>
      <div className="guide not-found">
        <h1 className="h1">This rota link doesn&rsquo;t work</h1>
        <p className="lead">Ask whoever shared it to send you a new link, or upload the rota yourself.</p>
        <div style={{ marginTop: "2rem" }}>
          <Uploader />
        </div>
      </div>
    </GuideShell>
  );
}
