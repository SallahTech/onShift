import { promises as fs } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import type { Feed, Rota, Shift, Team } from "./types";
import { newId } from "./util";

export interface Store {
  createTeam(tz: string): Promise<Team>;
  getTeam(id: string): Promise<Team | null>;
  createRota(rota: Omit<Rota, "id" | "createdAt">, shifts: Omit<Shift, "id" | "rotaId">[]): Promise<Rota>;
  listRotas(teamId: string): Promise<Rota[]>; // newest first
  listShifts(teamId: string, personKey: string): Promise<Shift[]>;
  listTeamShifts(teamId: string): Promise<Shift[]>;
  getShift(id: string): Promise<Shift | null>;
  updateShift(id: string, patch: Partial<Pick<Shift, "date" | "start" | "end" | "label" | "kind">>): Promise<Shift | null>;
  deleteShift(id: string): Promise<void>;
  getOrCreateFeed(teamId: string, personKey: string, personName: string): Promise<Feed>;
  getFeed(token: string): Promise<Feed | null>;
  /** Adds one hit to `key` in the current fixed window and returns the new count. */
  hit(key: string, windowSeconds: number): Promise<number>;
}

/* ------------------------------------------------------------------ */
/* Local JSON file store: zero setup, for development only.            */
/* ------------------------------------------------------------------ */

interface Db {
  teams: Team[];
  rotas: Rota[];
  shifts: Shift[];
  feeds: Feed[];
  limits?: Record<string, { window: number; count: number }>;
}

class JsonStore implements Store {
  private file = path.join(process.cwd(), ".data", "db.json");
  private queue: Promise<unknown> = Promise.resolve();

  private async read(): Promise<Db> {
    try {
      return JSON.parse(await fs.readFile(this.file, "utf8"));
    } catch {
      return { teams: [], rotas: [], shifts: [], feeds: [] };
    }
  }

  /** Serialises writes so concurrent requests don't clobber each other. */
  private mutate<T>(fn: (db: Db) => T): Promise<T> {
    const run = this.queue.then(async () => {
      const db = await this.read();
      const result = fn(db);
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      await fs.writeFile(this.file, JSON.stringify(db, null, 2));
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  createTeam(tz: string) {
    return this.mutate((db) => {
      const team: Team = { id: newId(9), tz, createdAt: new Date().toISOString() };
      db.teams.push(team);
      return team;
    });
  }

  async getTeam(id: string) {
    return (await this.read()).teams.find((t) => t.id === id) ?? null;
  }

  createRota(input: Omit<Rota, "id" | "createdAt">, shifts: Omit<Shift, "id" | "rotaId">[]) {
    return this.mutate((db) => {
      const rota: Rota = { ...input, id: newId(9), createdAt: new Date().toISOString() };
      db.rotas.push(rota);
      for (const s of shifts) db.shifts.push({ ...s, id: newId(9), rotaId: rota.id });
      return rota;
    });
  }

  async listRotas(teamId: string) {
    return (await this.read()).rotas
      .filter((r) => r.teamId === teamId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listShifts(teamId: string, key: string) {
    return (await this.read()).shifts.filter((s) => s.teamId === teamId && s.personKey === key);
  }

  async listTeamShifts(teamId: string) {
    return (await this.read()).shifts.filter((s) => s.teamId === teamId);
  }

  async getShift(id: string) {
    return (await this.read()).shifts.find((s) => s.id === id) ?? null;
  }

  updateShift(id: string, patch: Partial<Shift>) {
    return this.mutate((db) => {
      const s = db.shifts.find((x) => x.id === id);
      if (!s) return null;
      Object.assign(s, patch, { confidence: "high", note: null });
      return s;
    });
  }

  async deleteShift(id: string) {
    await this.mutate((db) => {
      db.shifts = db.shifts.filter((s) => s.id !== id);
    });
  }

  getOrCreateFeed(teamId: string, key: string, personName: string) {
    return this.mutate((db) => {
      const existing = db.feeds.find((f) => f.teamId === teamId && f.personKey === key);
      if (existing) return existing;
      const feed: Feed = { token: newId(18), teamId, personKey: key, personName, createdAt: new Date().toISOString() };
      db.feeds.push(feed);
      return feed;
    });
  }

  async getFeed(token: string) {
    return (await this.read()).feeds.find((f) => f.token === token) ?? null;
  }

  hit(key: string, windowSeconds: number) {
    return this.mutate((db) => {
      const window = Math.floor(Date.now() / 1000 / windowSeconds);
      db.limits ??= {};
      const entry = db.limits[key];
      if (!entry || entry.window !== window) db.limits[key] = { window, count: 0 };
      return ++db.limits[key].count;
    });
  }
}

/* ------------------------------------------------------------------ */
/* Postgres store. Schema lives in db/schema.sql.                      */
/* ------------------------------------------------------------------ */

type Row = Record<string, unknown>;
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

const toTeam = (r: Row): Team => ({ id: r.id as string, tz: r.tz as string, createdAt: iso(r.created_at) });
const toRota = (r: Row): Rota => ({
  id: r.id as string,
  teamId: r.team_id as string,
  title: (r.title as string) ?? null,
  periodStart: r.period_start as string,
  periodEnd: r.period_end as string,
  people: r.people as string[],
  createdAt: iso(r.created_at),
});
const toShift = (r: Row): Shift => ({
  id: r.id as string,
  rotaId: r.rota_id as string,
  teamId: r.team_id as string,
  personKey: r.person_key as string,
  personName: r.person_name as string,
  date: r.date as string,
  start: (r.start_time as string) ?? null,
  end: (r.end_time as string) ?? null,
  kind: r.kind as Shift["kind"],
  label: (r.label as string) ?? null,
  confidence: r.confidence as Shift["confidence"],
  note: (r.note as string) ?? null,
});
const toFeed = (r: Row): Feed => ({
  token: r.token as string,
  teamId: r.team_id as string,
  personKey: r.person_key as string,
  personName: r.person_name as string,
  createdAt: iso(r.created_at),
});

class PgStore implements Store {
  constructor(private sql: postgres.Sql) {}

  async createTeam(tz: string) {
    const [r] = await this.sql`insert into teams (id, tz) values (${newId(9)}, ${tz}) returning *`;
    return toTeam(r);
  }

  async getTeam(id: string) {
    const [r] = await this.sql`select * from teams where id = ${id}`;
    return r ? toTeam(r) : null;
  }

  async createRota(input: Omit<Rota, "id" | "createdAt">, shifts: Omit<Shift, "id" | "rotaId">[]) {
    return this.sql.begin(async (tx) => {
      const [r] = await tx`
        insert into rotas (id, team_id, title, period_start, period_end, people)
        values (${newId(9)}, ${input.teamId}, ${input.title}, ${input.periodStart}, ${input.periodEnd}, ${tx.json(input.people)})
        returning *`;
      if (shifts.length) {
        const rows = shifts.map((s) => ({
          id: newId(9),
          rota_id: r.id,
          team_id: s.teamId,
          person_key: s.personKey,
          person_name: s.personName,
          date: s.date,
          start_time: s.start,
          end_time: s.end,
          kind: s.kind,
          label: s.label,
          confidence: s.confidence,
          note: s.note,
        }));
        await tx`insert into shifts ${tx(rows)}`;
      }
      return toRota(r);
    }) as Promise<Rota>;
  }

  async listRotas(teamId: string) {
    const rows = await this.sql`select * from rotas where team_id = ${teamId} order by created_at desc`;
    return rows.map(toRota);
  }

  async listShifts(teamId: string, key: string) {
    const rows = await this.sql`select * from shifts where team_id = ${teamId} and person_key = ${key}`;
    return rows.map(toShift);
  }

  async listTeamShifts(teamId: string) {
    const rows = await this.sql`select * from shifts where team_id = ${teamId}`;
    return rows.map(toShift);
  }

  async getShift(id: string) {
    const [r] = await this.sql`select * from shifts where id = ${id}`;
    return r ? toShift(r) : null;
  }

  async updateShift(id: string, patch: Partial<Pick<Shift, "date" | "start" | "end" | "label" | "kind">>) {
    const current = await this.getShift(id);
    if (!current) return null;
    const next = { ...current, ...patch };
    const [r] = await this.sql`
      update shifts set date = ${next.date}, start_time = ${next.start}, end_time = ${next.end},
        label = ${next.label}, kind = ${next.kind}, confidence = 'high', note = null
      where id = ${id} returning *`;
    return toShift(r);
  }

  async deleteShift(id: string) {
    await this.sql`delete from shifts where id = ${id}`;
  }

  async getOrCreateFeed(teamId: string, key: string, personName: string) {
    const [r] = await this.sql`
      insert into feeds (token, team_id, person_key, person_name)
      values (${newId(18)}, ${teamId}, ${key}, ${personName})
      on conflict (team_id, person_key) do update set person_name = excluded.person_name
      returning *`;
    return toFeed(r);
  }

  async getFeed(token: string) {
    const [r] = await this.sql`select * from feeds where token = ${token}`;
    return r ? toFeed(r) : null;
  }

  async hit(key: string, windowSeconds: number) {
    const window = Math.floor(Date.now() / 1000 / windowSeconds);
    const [r] = await this.sql`
      insert into rate_limits (key, window_id, count) values (${key}, ${window}, 1)
      on conflict (key, window_id) do update set count = rate_limits.count + 1
      returning count`;
    // Occasionally clear out old windows.
    if (Math.random() < 0.02) await this.sql`delete from rate_limits where updated_at < now() - interval '2 days'`;
    return Number(r.count);
  }
}

/* ------------------------------------------------------------------ */

const globalForStore = globalThis as unknown as { __store?: Store };

export function getStore(): Store {
  if (!globalForStore.__store) {
    const url = process.env.DATABASE_URL;
    globalForStore.__store = url ? new PgStore(postgres(url, { max: 5 })) : new JsonStore();
  }
  return globalForStore.__store;
}
