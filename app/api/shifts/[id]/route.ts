import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { isDate, isTime } from "@/lib/util";

async function owned(id: string, teamId: unknown) {
  const shift = await getStore().getShift(id);
  return shift && shift.teamId === teamId ? shift : null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (!(await owned(id, body.teamId))) return NextResponse.json({ error: "Shift not found." }, { status: 404 });

  const patch: Record<string, unknown> = {};
  if (body.date !== undefined) {
    if (!isDate(body.date)) return NextResponse.json({ error: "Pick a valid date." }, { status: 400 });
    patch.date = body.date;
  }
  if (body.start !== undefined || body.end !== undefined) {
    const allDay = body.start === null && body.end === null;
    if (!allDay && !(isTime(body.start) && isTime(body.end))) {
      return NextResponse.json({ error: "Add both a start and an end time." }, { status: 400 });
    }
    patch.start = body.start;
    patch.end = body.end;
  }
  const shift = await getStore().updateShift(id, patch);
  return NextResponse.json({ shift });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teamId = new URL(req.url).searchParams.get("teamId");
  if (!(await owned(id, teamId))) return NextResponse.json({ error: "Shift not found." }, { status: 404 });
  await getStore().deleteShift(id);
  return NextResponse.json({ ok: true });
}
