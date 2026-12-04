/**
 * Accuracy test for rota reading.
 *
 *   yarn eval                 run every case in eval/cases
 *   yarn eval night           only cases whose file name contains "night"
 *   yarn eval --model NAME    try a different model
 *   yarn eval --concurrency 2
 *
 * Each case is an image or PDF plus an answer key with the same name:
 *   eval/cases/ward-7.jpg
 *   eval/cases/ward-7.expected.json
 *
 * A photo with no answer key gets a draft one (ward-7.draft.json) written by the model.
 * Check it against the photo, fix it, and rename it to .expected.json.
 */
import { existsSync, promises as fs } from "node:fs";
import path from "node:path";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const model = flag("model");
const concurrency = Number(flag("concurrency") ?? 3);
const filter = args[0];
if (model) process.env.ANTHROPIC_MODEL = model;

// Imported after env is loaded, so the model and key are picked up.
const { extractRota, isDemoMode } = await import("../lib/extract");
const { scoreCase, draftFromResult } = await import("../lib/score");
type CaseScore = import("../lib/score").CaseScore;
type AnswerKey = import("../lib/score").AnswerKey;

const CASES = path.join(process.cwd(), "eval", "cases");
const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".pdf": "application/pdf" };

if (isDemoMode()) {
  console.error("Add ANTHROPIC_API_KEY to .env.local first: the test needs the real model.");
  process.exit(1);
}

const files = (await fs.readdir(CASES))
  .filter((f) => TYPES[path.extname(f).toLowerCase()])
  .filter((f) => !filter || f.includes(filter))
  .sort();

if (!files.length) {
  console.error(`No rota images found in eval/cases${filter ? ` matching "${filter}"` : ""}.`);
  process.exit(1);
}

const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
const outDir = path.join(process.cwd(), "eval", "results", stamp);
await fs.mkdir(outDir, { recursive: true });

type Row = { name: string; score?: CaseScore; seconds: number; error?: string; drafted?: boolean };
const rows: Row[] = [];

async function runOne(file: string): Promise<Row> {
  const name = file.replace(/\.[^.]+$/, "");
  const keyPath = path.join(CASES, `${name}.expected.json`);
  const key: AnswerKey | null = existsSync(keyPath) ? JSON.parse(await fs.readFile(keyPath, "utf8")) : null;
  const today = key?.today ?? new Date().toISOString().slice(0, 10);
  const bytes = await fs.readFile(path.join(CASES, file));

  const t0 = Date.now();
  try {
    const got = await extractRota({ bytes, mediaType: TYPES[path.extname(file).toLowerCase()] }, today);
    const seconds = (Date.now() - t0) / 1000;
    await fs.writeFile(path.join(outDir, `${name}.result.json`), JSON.stringify(got, null, 2));
    if (!key) {
      await fs.writeFile(path.join(CASES, `${name}.draft.json`), JSON.stringify(draftFromResult(got, today), null, 2));
      return { name, seconds, drafted: true };
    }
    return { name, seconds, score: scoreCase(key, got) };
  } catch (err) {
    // A rota that can't be read counts as every shift missed.
    const empty = { title: null, periodStart: "", periodEnd: "", people: [] };
    return {
      name,
      seconds: (Date.now() - t0) / 1000,
      error: err instanceof Error ? err.message : String(err),
      score: key ? scoreCase(key, empty) : undefined,
    };
  }
}

console.log(`Reading ${files.length} rota${files.length === 1 ? "" : "s"} with ${process.env.ANTHROPIC_MODEL || "the default model"}…\n`);
const queue = [...files];
await Promise.all(
  Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      const row = await runOne(f);
      rows.push(row);
      const s = row.score;
      console.log(
        row.error
          ? `  ✗ ${row.name}: ${row.error}`
          : row.drafted
            ? `  • ${row.name}: no answer key yet, wrote ${row.name}.draft.json`
            : `  ${s!.silentErrors ? "✗" : "✓"} ${row.name}: ${s!.correct}/${s!.expectedShifts} correct, ${s!.silentErrors} silent errors (${row.seconds.toFixed(0)}s)`,
      );
    }
  }),
);

/* ---------------- report ---------------- */

rows.sort((a, b) => a.name.localeCompare(b.name));
const scored = rows.filter((r) => r.score);
const sum = (f: (s: CaseScore) => number) => scored.reduce((n, r) => n + f(r.score!), 0);
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "n/a");

const expected = sum((s) => s.expectedShifts);
const correct = sum((s) => s.correct);
const silent = sum((s) => s.silentErrors);
const flagged = sum((s) => s.flaggedErrors);

const lines: string[] = [
  `# Rota reading test, ${stamp}`,
  "",
  `Model: ${process.env.ANTHROPIC_MODEL || "default"}`,
  "",
  "## Summary",
  "",
  `- **Correct shifts:** ${correct} of ${expected} (${pct(correct, expected)})`,
  `- **Silent errors:** ${silent}. Wrong or invented shifts not marked as uncertain; these would land in someone's calendar unnoticed. This is the number to push towards zero.`,
  `- **Caught errors:** ${flagged}. Wrong shifts that were underlined in red for the user to check.`,
  `- **Needless flags:** ${sum((s) => s.needlessFlags)}. Correct shifts marked uncertain anyway.`,
  "",
  "| Case | Correct | Silent errors | Caught errors | Time |",
  "| --- | --- | --- | --- | --- |",
  ...rows.map((r) =>
    r.score && !r.error
      ? `| ${r.name} | ${r.score.correct}/${r.score.expectedShifts} (${pct(r.score.correct, r.score.expectedShifts)}) | ${r.score.silentErrors} | ${r.score.flaggedErrors} | ${r.seconds.toFixed(0)}s |`
      : `| ${r.name} | ${r.error ? `failed: ${r.error}` : "no answer key yet"} | | | ${r.seconds.toFixed(0)}s |`,
  ),
  "",
  "## Problems by case",
];

for (const r of scored) {
  if (!r.score!.problems.length || r.error) continue;
  lines.push("", `### ${r.name}`, "");
  for (const p of r.score!.problems) {
    const mark = "flagged" in p ? (p.flagged ? " (flagged)" : " **(silent)**") : "";
    if (p.type === "missing-person") lines.push(`- Missing person: ${p.person}`);
    else if (p.type === "extra-person") lines.push(`- Invented person: ${p.person}`);
    else if (p.type === "missing-shift") lines.push(`- ${p.person}, ${p.date}: missed ${p.expected}`);
    else if (p.type === "extra-shift") lines.push(`- ${p.person}, ${p.date}: invented ${p.got}${mark}`);
    else lines.push(`- ${p.person}, ${p.date}: expected ${p.expected}, got ${p.got}${mark}`);
  }
}

await fs.writeFile(path.join(outDir, "report.md"), lines.join("\n") + "\n");
console.log(`\nCorrect shifts: ${correct}/${expected} (${pct(correct, expected)}). Silent errors: ${silent}. Caught errors: ${flagged}.`);
console.log(`Full report: ${path.relative(process.cwd(), path.join(outDir, "report.md"))}`);
