import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { currentShifts } from "@/lib/time";
import { personKey } from "@/lib/util";

export async function GET(req: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const person = new URL(req.url).searchParams.get("person");
  if (!person) return NextResponse.json({ error: "Missing person." }, { status: 400 });

  const store = getStore();
  const [rotas, shifts] = await Promise.all([store.listRotas(teamId), store.listShifts(teamId, personKey(person))]);
  return NextResponse.json({ shifts: currentShifts(shifts, rotas) });
}
