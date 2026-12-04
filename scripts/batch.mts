/**
 * Fill the library: generate guides for every app in scripts/apps-100.txt that
 * doesn't have one yet. Runs 1 at a time (free-tier rate limits). Needs GEMINI_API_KEY.
 *   npx tsx --env-file=.env.local scripts/batch.mts [limit]
 */
import { readFileSync } from "node:fs";
import { generateGuide } from "../src/lib/agent";
import { getGuide, slugify } from "../src/lib/store";

const limit = Number(process.argv[2] ?? 100);
const apps = readFileSync("scripts/apps-100.txt", "utf8").split("\n").map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
const todo: string[] = [];
for (const a of apps) if (!(await getGuide(slugify(a)))) todo.push(a);
const queue = todo.slice(0, limit);
console.log(`${queue.length} to generate`);
await Promise.all(
  Array.from({ length: 1 }, async () => {
    while (queue.length) {
      const app = queue.shift()!;
      try {
        const g = await generateGuide(app, () => {});
        const ok = (g.checks ?? []).filter((c) => c.result === "found").length;
        console.log(`✓ ${app}: ${g.verdict.difficulty}, ${ok}/${g.checks?.length ?? 0} quotes found`);
      } catch (e) {
        console.log(`✗ ${app}: ${e instanceof Error ? e.message : e}`);
      }
    }
  }),
);
