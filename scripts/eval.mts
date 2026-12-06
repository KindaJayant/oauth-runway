/**
 * Eval: how good are agent-generated guides?
 *
 * Ground truth = the 6 curated guides (researched by hand, every quote verified).
 * For each, we run the live agent on the same app and score its guide against the
 * curated one, plus checks that apply to every guide:
 *
 *   agreement   difficulty, Composio managed-app answer, and whether the time
 *               ranges overlap (first connection / public launch)
 *   key facts   facts that changed recently and that stale model memory gets wrong
 *               (e.g. Spotify's 5-user dev mode, DocuSign's paid-account go-live)
 *   evidence    share of claims "sourced", and quotes found on the live page
 *   structure   tracks, both owners present, agent drafts, uncertainties, no
 *               dangling evidence ids, sane duration ranges
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/eval.mts --generate github spotify   # run agent, then score
 *   npx tsx scripts/eval.mts                                                  # score saved runs in eval/runs
 * Writes eval/RESULTS.md.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Guide } from "../src/lib/schema";
import { github } from "../src/data/guides/github";
import { slack } from "../src/data/guides/slack";
import { gmail } from "../src/data/guides/gmail";
import { docusign } from "../src/data/guides/docusign";
import { shopify } from "../src/data/guides/shopify";
import { spotify } from "../src/data/guides/spotify";

const CURATED: Record<string, Guide> = { github, slack, gmail, docusign, shopify, spotify };

/** Facts a correct, current guide must contain (regex over the guide's text). */
const KEY_FACTS: Record<string, [string, RegExp][]> = {
  github: [["Up to 10 callback URLs", /\b10 callback/i]],
  slack: [
    ["Rate limit on non-Marketplace commercial apps (May 2025)", /1 request per minute|15 (messages|objects)/i],
    ["Marketplace review exists", /marketplace/i],
  ],
  gmail: [
    ["Restricted scopes need a CASA security assessment", /CASA/],
    ["Testing mode: 100 test users", /100 (test )?users/i],
    ["Testing mode: 7-day refresh tokens", /7[- ]day|7 days|seven days/i],
  ],
  docusign: [
    ["Go-live review", /go[- ]live/i],
    ["Production needs a paid account", /paid|billing|purchase/i],
  ],
  shopify: [["App Store review for public apps", /app store/i]],
  spotify: [
    ["Dev mode capped at 5 users", /\b5 (authenticated |allowlisted |test )?users|five users/i],
    ["Extended quota needs 250k+ MAU (May 2025)", /250,?000|250k/i],
  ],
};

const NOTES = `- **Ground truth was corrected once, after the 2026-12-06 run.** The agent rated Slack formal-review: an AI agent that reads message history hits the 1 request/minute cap on unlisted apps, so real launch means Marketplace review. My curated Slack guide said light-review while its own headline said the same thing about Marketplace, and it mixed two tracks in one launch time, breaking the rule the agent is held to. I fixed the curated guide. Agreement before the fix: 89% (16/18); after: 94% (17/18).
- **Spotify's timing "miss" is a scoring artifact.** Both guides say public launch isn't available without 250k+ MAU, but the curated range is stored as a non-numeric "not available".
- **Models are mixed per run** because free daily quotas run out mid-run; the Model column shows what each guide used. Baseline on lite models only: [RESULTS-lite.md](RESULTS-lite.md) (78% agreement, 67% quotes found).`;

const overlap = (a: { minHours: number; maxHours: number }, b: { minHours: number; maxHours: number }) =>
  a.minHours <= b.maxHours * 1.5 && b.minHours <= a.maxHours * 1.5; // 50% tolerance

function structure(g: Guide) {
  const ids = new Set(g.evidence.map((e) => e.id));
  const refs = [
    ...g.tracks.flatMap((t) => t.evidenceIds),
    ...g.steps.flatMap((s) => s.evidenceIds),
    ...g.requirements.flatMap((r) => r.evidenceIds),
    ...g.blockers.flatMap((b) => b.evidenceIds),
  ];
  const durations = [g.verdict.firstConnection, g.verdict.publicLaunch, ...g.tracks.flatMap((t) => [t.handsOn, t.wait])];
  const checks: [string, boolean][] = [
    ["2+ tracks", g.tracks.length >= 2],
    ["Developer portal URL", /^https?:\/\//.test(g.app.devPortalUrl)],
    ["Steps for both agent and human", g.steps.some((s) => s.owner === "agent") && g.steps.some((s) => s.owner === "you")],
    ["Agent drafts", g.agentDrafts.length > 0],
    ["Uncertainties listed", g.uncertainties.length > 0],
    ["No dangling evidence ids", refs.every((r) => ids.has(r))],
    ["Duration ranges valid (min ≤ max)", durations.every((d) => d.minHours <= d.maxHours)],
    ["First connection ≤ public launch", g.verdict.firstConnection.minHours <= g.verdict.publicLaunch.maxHours],
    ["Composio callback in setup", /backend\.composio\.dev/.test(g.composioSetup.redirectNote)],
  ];
  return checks;
}

function evidence(g: Guide) {
  const sourced = g.evidence.filter((e) => e.status === "sourced").length;
  const found = (g.checks ?? []).filter((c) => c.result === "found").length;
  const checked = (g.checks ?? []).length;
  return { claims: g.evidence.length, sourced, found, checked };
}

// ---- optionally generate ----------------------------------------------------
const args = process.argv.slice(2);
if (args[0] === "--generate") {
  const { generateGuide } = await import("../src/lib/agent");
  for (const slug of args.slice(1).length ? args.slice(1) : Object.keys(CURATED)) {
    const name = CURATED[slug]?.app.name ?? slug;
    process.stdout.write(`generating ${name}… `);
    try {
      const g = await generateGuide(name, () => {}, { persist: false });
      writeFileSync(`eval/runs/${slug}.json`, JSON.stringify(g, null, 2));
      console.log(`${Math.round((g.meta.durationMs ?? 0) / 1000)}s`);
    } catch (e) {
      console.log("FAILED", String((e as Error).message).slice(0, 200));
    }
  }
}

// ---- score ------------------------------------------------------------------
const runs = existsSync("eval/runs")
  ? readdirSync("eval/runs").filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(`eval/runs/${f}`, "utf8")) as Guide & { _slug?: string })
  : [];
let md = `# Eval results\n\nGenerated ${new Date().toISOString().slice(0, 10)} by \`scripts/eval.mts\`. Ground truth: the curated, hand-verified guides.\n\n`;
md += "| App | Model | Time | Difficulty | Managed app | Time ranges overlap | Key facts | Quotes found | Sourced claims | Structure |\n|---|---|---|---|---|---|---|---|---|---|\n";
const detail: string[] = [];
const totals = { agree: 0, agreeOf: 0, facts: 0, factsOf: 0, found: 0, checked: 0, sourced: 0, claims: 0, struct: 0, structOf: 0 };

for (const g of runs) {
  const slug = Object.keys(CURATED).find((k) => slugOf(g) === k) ?? slugOf(g);
  const truth = CURATED[slug];
  const text = JSON.stringify(g);
  const ev = evidence(g);
  const st = structure(g);
  const facts = (KEY_FACTS[slug] ?? []).map(([label, re]) => [label, re.test(text)] as const);
  const cells: string[] = [g.app.name, (g.meta.model ?? "").replace(/gemini-/g, ""), `${Math.round((g.meta.durationMs ?? 0) / 1000)}s`];
  if (truth) {
    const diff = g.verdict.difficulty === truth.verdict.difficulty;
    const managed = g.composio.managedApp === truth.composio.managedApp;
    const times = overlap(g.verdict.firstConnection, truth.verdict.firstConnection) && overlap(g.verdict.publicLaunch, truth.verdict.publicLaunch);
    cells.push(
      `${diff ? "✅" : "❌"} ${g.verdict.difficulty}${diff ? "" : ` (truth: ${truth.verdict.difficulty})`}`,
      `${managed ? "✅" : "❌"} ${g.composio.managedApp}${managed ? "" : ` (truth: ${truth.composio.managedApp})`}`,
      `${times ? "✅" : "❌"} ${g.verdict.firstConnection.label} / ${g.verdict.publicLaunch.label}${times ? "" : ` (truth: ${truth.verdict.firstConnection.label} / ${truth.verdict.publicLaunch.label})`}`,
    );
    totals.agree += +diff + +managed + +times;
    totals.agreeOf += 3;
  } else cells.push("–", "–", "–");
  const fOk = facts.filter(([, ok]) => ok).length;
  cells.push(facts.length ? `${fOk}/${facts.length}` : "–");
  cells.push(`${ev.found}/${ev.checked}`, `${ev.sourced}/${ev.claims}`, `${st.filter(([, ok]) => ok).length}/${st.length}`);
  md += `| ${cells.join(" | ")} |\n`;
  totals.facts += fOk; totals.factsOf += facts.length;
  totals.found += ev.found; totals.checked += ev.checked;
  totals.sourced += ev.sourced; totals.claims += ev.claims;
  totals.struct += st.filter(([, ok]) => ok).length; totals.structOf += st.length;
  const misses = [
    ...facts.filter(([, ok]) => !ok).map(([l]) => `missing key fact: ${l}`),
    ...st.filter(([, ok]) => !ok).map(([l]) => `structure: ${l}`),
    ...(g.checks ?? []).filter((c) => c.result !== "found").map((c) => `quote ${c.evidenceId}: ${c.result}`),
  ];
  if (misses.length) detail.push(`**${g.app.name}**\n${misses.map((m) => `- ${m}`).join("\n")}`);
}
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}% (${a}/${b})` : "–");
md += `\n**Totals:** agreement with ground truth ${pct(totals.agree, totals.agreeOf)} · key facts ${pct(totals.facts, totals.factsOf)} · quotes found ${pct(totals.found, totals.checked)} · sourced ${pct(totals.sourced, totals.claims)} · structure ${pct(totals.struct, totals.structOf)}\n`;
if (detail.length) md += `\n## Misses\n\n${detail.join("\n\n")}\n`;
md += `\n## Notes\n\n${NOTES}\n`;
writeFileSync("eval/RESULTS.md", md);
console.log(md);

function slugOf(g: Guide) {
  const s = g.app.slug.toLowerCase();
  return Object.keys(CURATED).find((k) => s.includes(k) || g.app.name.toLowerCase().includes(k)) ?? s;
}
