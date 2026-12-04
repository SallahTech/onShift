import { randomBytes } from "node:crypto";

/** Short, unguessable, URL-safe id. */
export function newId(bytes = 12): string {
  return randomBytes(bytes).toString("base64url");
}

/** "  Sarah  O'Neill " and "sarah o’neill" map to the same person. */
export function personKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function isDate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export function isTime(s: unknown): s is string {
  return typeof s === "string" && /^([01]\d|2[0-4]):[0-5]\d$/.test(s);
}
