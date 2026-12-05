import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TeamView } from "@/components/TeamView";
import { isDemoMode } from "@/lib/extract";
import { getStore } from "@/lib/store";
import { currentShifts } from "@/lib/time";
import { personKey } from "@/lib/util";

export const dynamic = "force-dynamic";

/*
  Team pages list coworkers' names and working hours, so search engines must
  never index them, even if a link gets posted somewhere public. (next.config
  also sends an X-Robots-Tag header for these and the calendar feeds.) They
  still get a proper preview, since the link is shared in group chats.
*/
export const metadata: Metadata = {
  title: "Find your name on the rota | RotaSnap",
  description: "Tap your name and add your shifts to your calendar.",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    siteName: "RotaSnap",
    title: "Find your name on the rota",
    description: "Tap your name and add your shifts to your calendar.",
    // Set explicitly: defining openGraph here replaces the root one, so the
    // app/opengraph-image.png preview isn't inherited automatically.
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "RotaSnap" }],
  },
  twitter: { card: "summary_large_image", images: ["/opengraph-image.png"] },
};

export default async function TeamPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const store = getStore();
  const team = await store.getTeam(teamId);
  if (!team) notFound();

  const [rotas, shifts] = await Promise.all([store.listRotas(teamId), store.listTeamShifts(teamId)]);
  const latest = rotas[0];
  if (!latest) notFound();

  const current = currentShifts(shifts, rotas);
  const counts = new Map<string, number>();
  for (const s of current) counts.set(s.personKey, (counts.get(s.personKey) ?? 0) + 1);

  // Everyone on the newest rota, plus anyone from older rotas who still has upcoming shifts.
  const seen = new Set<string>();
  const people: { name: string; count: number }[] = [];
  for (const name of [...latest.people, ...rotas.slice(1).flatMap((r) => r.people)]) {
    const key = personKey(name);
    if (seen.has(key) || !counts.get(key)) continue;
    seen.add(key);
    people.push({ name, count: counts.get(key)! });
  }

  return (
    <TeamView
      teamId={teamId}
      title={latest.title}
      periodStart={latest.periodStart}
      periodEnd={latest.periodEnd}
      people={people}
      demo={isDemoMode()}
    />
  );
}
