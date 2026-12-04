import { buildCalendar } from "@/lib/ics";
import { getStore } from "@/lib/store";
import { currentShifts } from "@/lib/time";

// Calendar apps poll this URL every few hours; it always reflects the newest rota.
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const token = file.replace(/\.ics$/, "");
  const store = getStore();
  const feed = await store.getFeed(token);
  if (!feed) return new Response("Calendar not found", { status: 404 });

  const [team, rotas, shifts] = await Promise.all([
    store.getTeam(feed.teamId),
    store.listRotas(feed.teamId),
    store.listShifts(feed.teamId, feed.personKey),
  ]);

  const body = buildCalendar({
    name: feed.personName.split(" ")[0],
    tz: team?.tz ?? "UTC",
    shifts: currentShifts(shifts, rotas),
    host: new URL(req.url).hostname,
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="shifts.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
