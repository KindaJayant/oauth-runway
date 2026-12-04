import { DIFFICULTY_LABEL, type Guide } from "./schema";

const OWNER = { agent: "Agent can do", you: "You", provider: "Waiting on provider" } as const;

/** Plain-markdown export so a guide can be pasted into an issue, doc or PR. */
export function guideToMarkdown(g: Guide, url?: string): string {
  const ev = (ids: string[]) =>
    ids.length ? " " + ids.map((id) => `[${id}]`).join("") : "";
  const L: string[] = [];
  L.push(`# ${g.app.name}: OAuth app setup & approval`);
  L.push("");
  L.push(`**${DIFFICULTY_LABEL[g.verdict.difficulty]}.** ${g.verdict.headline}`);
  L.push("");
  L.push(`- First connection: **${g.verdict.firstConnection.label}**`);
  L.push(`- Public launch: **${g.verdict.publicLaunch.label}**`);
  L.push(`- Composio managed app available: **${g.composio.managedApp}**. ${g.composio.note}`);
  L.push("");
  L.push(`## Which track are you on?`);
  for (const t of g.tracks) {
    L.push(`- **${t.label}** (${t.when}): hands-on ${t.handsOn.label}, wait ${t.wait.label}. Review: ${t.review}. Limits: ${t.limits}${ev(t.evidenceIds)}`);
  }
  L.push("");
  L.push(`## Steps`);
  g.steps.forEach((s, i) => {
    const tracks = s.trackIds.length ? ` _(tracks: ${s.trackIds.join(", ")})_` : "";
    L.push(`${i + 1}. [ ] **${s.title}** (${OWNER[s.owner]})${tracks}: ${s.detail}${ev(s.evidenceIds)}`);
  });
  L.push("");
  L.push(`## Composio setup`);
  L.push(`- ${g.composioSetup.redirectNote}`);
  L.push(`- ${g.composioSetup.credentials}`);
  if (g.requirements.length) {
    L.push("", `## Requirements`);
    for (const r of g.requirements) L.push(`- **${r.item}**: ${r.detail}${ev(r.evidenceIds)}`);
  }
  if (g.blockers.length) {
    L.push("", `## Common blockers`);
    for (const b of g.blockers) L.push(`- **${b.issue}**: you'll see: ${b.signal}. Fix: ${b.fix}${ev(b.evidenceIds)}`);
  }
  if (g.ongoing.length) {
    L.push("", `## After launch`);
    for (const o of g.ongoing) L.push(`- ${o}`);
  }
  if (g.agentDrafts.length) {
    L.push("", `## Drafts prepared by the agent`);
    for (const a of g.agentDrafts) L.push(`### ${a.title}`, "", a.body, "");
  }
  if (g.uncertainties.length) {
    L.push("", `## Not verified / may change`);
    for (const u of g.uncertainties) L.push(`- ${u}`);
  }
  L.push("", `## Evidence`);
  for (const e of g.evidence) {
    const c = g.checks?.find((c) => c.evidenceId === e.id);
    const check = c ? ` (quote check: ${c.result})` : "";
    L.push(`- [${e.id}] _${e.status}, ${e.sourceType}_: ${e.claim}${e.url ? ` (${e.url})` : ""}${e.quote ? `: "${e.quote}"` : ""}${check}`);
  }
  L.push("");
  L.push(`_${g.meta.method === "curated" ? "Curated" : "Agent-generated"} · ${g.meta.lastVerified ?? g.meta.generatedAt.slice(0, 10)}${url ? ` · ${url}` : ""}_`);
  return L.join("\n");
}
