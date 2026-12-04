import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { personKey } from "@/lib/util";

export async function POST(req: Request) {
  const { teamId, person } = await req.json().catch(() => ({}));
  if (typeof teamId !== "string" || typeof person !== "string" || !person.trim()) {
    return NextResponse.json({ error: "Missing team or name." }, { status: 400 });
  }
  const store = getStore();
  if (!(await store.getTeam(teamId))) return NextResponse.json({ error: "Rota not found." }, { status: 404 });
  const feed = await store.getOrCreateFeed(teamId, personKey(person), person.trim());
  return NextResponse.json({ token: feed.token });
}
