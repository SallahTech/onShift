import { createHash } from "node:crypto";
import { getStore } from "./store";

/**
 * Every upload costs a model call, so two limits protect the bill:
 * one per person (by IP address), and a global daily cap as a backstop.
 * Both can be changed with environment variables.
 */
const PER_HOUR = Number(process.env.UPLOAD_LIMIT_PER_HOUR || 12);
const PER_DAY_TOTAL = Number(process.env.UPLOAD_LIMIT_PER_DAY || 500);

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || "local";
}

export type LimitResult = { ok: true } | { ok: false; message: string; retryAfterSeconds: number };

export async function checkUploadLimit(req: Request): Promise<LimitResult> {
  const store = getStore();
  // Store a hash, not the raw IP address.
  const who = createHash("sha256").update(clientIp(req)).digest("base64url").slice(0, 16);

  const mine = await store.hit(`upload:ip:${who}`, 3600);
  if (mine > PER_HOUR) {
    return {
      ok: false,
      message: "You've uploaded a lot of rotas in the last hour. Try again later.",
      retryAfterSeconds: 3600 - (Math.floor(Date.now() / 1000) % 3600),
    };
  }

  const everyone = await store.hit("upload:all", 86400);
  if (everyone > PER_DAY_TOTAL) {
    return {
      ok: false,
      message: "RotaSnap is very busy today. Try again tomorrow.",
      retryAfterSeconds: 86400 - (Math.floor(Date.now() / 1000) % 86400),
    };
  }

  return { ok: true };
}
