/**
 * Re-checks every quote in the curated guides against its live source page and
 * writes src/data/guides/checks.json. Run: npm run check-seeds
 */
import { writeFileSync } from "node:fs";
import { checkAll } from "../src/lib/checks";
import { github } from "../src/data/guides/github";
import { slack } from "../src/data/guides/slack";
import { gmail } from "../src/data/guides/gmail";
import { docusign } from "../src/data/guides/docusign";
import { shopify } from "../src/data/guides/shopify";
import { spotify } from "../src/data/guides/spotify";

const guides = [github, slack, gmail, docusign, shopify, spotify];
const out: Record<string, unknown> = {};
for (const g of guides) {
  const checks = await checkAll(g.evidence.filter((e) => e.status === "sourced"));
  out[g.app.slug] = checks;
  const tally = checks.reduce<Record<string, number>>((a, c) => ((a[c.result] = (a[c.result] ?? 0) + 1), a), {});
  console.log(g.app.slug.padEnd(10), JSON.stringify(tally));
  for (const c of checks.filter((c) => c.result !== "found")) {
    const ev = g.evidence.find((e) => e.id === c.evidenceId)!;
    console.log(`   ${c.result.padEnd(11)} ${c.evidenceId} ${c.httpStatus ?? ""} ${ev.url}  «${ev.quote}»`);
  }
}
writeFileSync("src/data/guides/checks.json", JSON.stringify(out, null, 2));
