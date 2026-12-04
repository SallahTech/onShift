import { NextResponse } from "next/server";
import { extractRota, ExtractionError } from "@/lib/extract";
import { checkUploadLimit } from "@/lib/ratelimit";
import { getStore } from "@/lib/store";
import { personKey } from "@/lib/util";

export const runtime = "nodejs";
export const maxDuration = 120; // reading a dense rota can take a while

const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_BYTES = 12 * 1024 * 1024;

function validTz(tz: unknown): string {
  if (typeof tz !== "string") return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Add a photo, screenshot or PDF of the rota." }, { status: 400 });
  }
  if (!TYPES.includes(file.type)) {
    return NextResponse.json({ error: "That file type isn't supported. Use a photo (JPG, PNG) or a PDF." }, { status: 415 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "That file is over 12 MB. Try a screenshot or a smaller PDF." }, { status: 413 });
  }

  const limit = await checkUploadLimit(req);
  if (!limit.ok) {
    return NextResponse.json(
      { error: limit.message },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const store = getStore();
  const tz = validTz(form?.get("tz"));
  const requestedTeam = form?.get("teamId");
  let team = typeof requestedTeam === "string" && requestedTeam ? await store.getTeam(requestedTeam) : null;

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: team?.tz ?? tz }).format(new Date());

  let extracted;
  try {
    extracted = await extractRota({ bytes: Buffer.from(await file.arrayBuffer()), mediaType: file.type }, today);
  } catch (err) {
    if (err instanceof ExtractionError) {
      return NextResponse.json({ error: `${err.message} Make sure the whole rota is in the photo and the text is sharp.` }, { status: 422 });
    }
    console.error("extraction failed", err);
    return NextResponse.json({ error: "Reading the rota failed. Try again in a moment." }, { status: 502 });
  }

  if (!team) team = await store.createTeam(tz);

  await store.createRota(
    {
      teamId: team.id,
      title: extracted.title,
      periodStart: extracted.periodStart,
      periodEnd: extracted.periodEnd,
      people: extracted.people.map((p) => p.name),
    },
    extracted.people.flatMap((p) =>
      p.shifts.map((s) => ({ ...s, teamId: team!.id, personKey: personKey(p.name), personName: p.name })),
    ),
  );

  return NextResponse.json({ teamId: team.id });
}
