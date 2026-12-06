import { Panel } from "@/components/ui";
import { SEED_GUIDES } from "@/data/guides";

const CORRECTIONS = [
  ["GitHub", "OAuth apps allow one callback URL", "Up to 10 since Aug 2026; new apps get 8-hour tokens + refresh by default"],
  ["DocuSign", "Go-Live needs 20 successful API calls, then a review", "Replaced Oct 2025 by in-app validation: instant, 24–48 h review, or not allowed"],
  ["Spotify", "Development mode allows 25 users", "5 users, Premium-only (Feb 2026); Extended Quota only for orgs with 250k+ MAU (May 2025)"],
  ["Xero", "Uncertified apps are capped at 25 connections", "Paid tiers since 2026 (Starter 5 → Enterprise unlimited); certification from Plus up"],
  ["Slack", "Public distribution needs Marketplace approval", "No review needed, but unlisted commercial apps get 1 req/min × 15 messages on history reads (May 2025)"],
  ["Google", "CASA assessment costs $15k–$75k", "Google charges nothing; labs quote ~$500–$4,500 (the $15k–75k figure is from 2019)"],
];

const CHECKER_FINDINGS = [
  ["The eval caught my own ground truth", "Scoring the agent against the curated guides, it rated Slack formal-review: an AI agent reading message history hits the 1 request/minute cap on unlisted apps, so real launch means Marketplace review. My curated Slack guide said light-review while its own headline said the same. Fixed and disclosed in eval/RESULTS.md."],
  ["Composio's own docs disagree on the callback URL", "Found by the live agent on its first run (Notion). Every toolkit page we checked (GitHub, Slack, Gmail, HubSpot, Linear, Zoom, Notion) tells you to register …/api/v1/auth-apps/add, while the custom auth config docs recommend …/api/v3/toolkits/auth/callback and note the v1 URL “remains supported”. A developer who mixes the two gets redirect_uri_mismatch. Every guide now says which to use and that both sides must match."],
  ["The setup attempt caught docs lagging the UI", "An agent registered a real GitHub OAuth app (then deleted it). The docs, and our quote from them, still describe one \"Authorization callback URL\" field; the live form has a Redirect URIs list with a per-URI \"Allow wildcard matching\" checkbox the docs don't mention. A quote check can't catch that: the quote was still on the page. The guide now warns to leave wildcard matching off."],
  ["Misquote caught", "A research agent's GitHub quote paraphrased the docs (\"In the 'Authorization callback URL' field\"). The page actually says “type the callback URL of your app. You can enter up to 10 callback URLs”. Fixed."],
  ["Checker bug: inline scripts", "A stray “<” in Google's inline JavaScript made the tag-stripper swallow real text, so three true quotes looked missing. Fixed by dropping script/style blocks before stripping tags."],
  ["Checker bug: localisation", "Google served the checker an Indonesian page based on IP, so English quotes “disappeared”. Fixed with hl=en and Accept-Language."],
  ["Checker bug: entities", "Shopify encodes apostrophes as &#x27;, so “can't” failed to match. Fixed with numeric entity decoding."],
  ["Weak quotes upgraded", "Quotes like “Restricted”, “$19” or “redirect” technically matched but proved nothing. Replaced with full sentences that state the claim."],
];

export default function MethodPage() {
  const totals = SEED_GUIDES.reduce(
    (a, g) => {
      a.claims += g.evidence.length;
      a.sourced += g.evidence.filter((e) => e.status === "sourced").length;
      a.found += (g.checks ?? []).filter((c) => c.result === "found").length;
      return a;
    },
    { claims: 0, sourced: 0, found: 0 },
  );
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">How we check</h1>
        <p className="text-muted">
          Developers rarely get stuck on the clicks. What they can&apos;t tell is whether launch is an hour away or six
          weeks, and whether the guide they found is still true. So every guide has two clocks and an evidence trail.
        </p>
      </div>

      <Panel className="pb-2 space-y-2 text-sm">
        <h2 className="font-semibold">What we learned about the problem</h2>
        <ul className="list-disc pl-5 space-y-1 text-muted">
          <li><b className="text-ink">The answer to “how long” depends on scopes and audience</b>, not on the app. Gmail is 30 minutes for a demo, about 2 weeks for send-only, and 6+ weeks plus a paid assessment if your agent reads mail. So guides have tracks, not one number.</li>
          <li><b className="text-ink">Your work and the waiting are different costs.</b> Developers can plan around 4 hours of work. Six weeks of review needs a product decision. We show them separately.</li>
          <li><b className="text-ink">You can usually ship something before approval</b> (test users, dev stores, demo environments), but the limits bite: 7-day tokens on Google, 5 users on Spotify, 15 messages per minute on unlisted Slack apps.</li>
          <li><b className="text-ink">The first question is whether you need your own app at all.</b> If Composio has a managed app, the guide says so first.</li>
          <li><b className="text-ink">Provider rules change fast.</b> 6 of the 7 providers we researched changed something material in the last 18 months, and our own first-draft assumptions were wrong for all six (below).</li>
        </ul>
      </Panel>

      <Panel className="pb-2 space-y-3 text-sm">
        <h2 className="font-semibold">Evidence levels</h2>
        <ul className="space-y-1 text-muted">
          <li><b className="text-ok">Tested</b>: performed in the provider&apos;s live portal. So far that&apos;s GitHub: an agent registered a test OAuth app on 2026-12-06 (and deleted it), which showed the docs lagging the UI. No approval process was gone through.</li>
          <li><b className="text-accent">Sourced</b>: an official (or explicitly labelled third-party/community) page plus a verbatim quote.</li>
          <li><b className="text-warn">Inferred</b>: reasoned from indirect evidence. Shown in amber everywhere it&apos;s referenced.</li>
        </ul>
        <p className="text-muted">
          <b className="text-ink">The quote check is code, not a model.</b> For every sourced claim we fetch the URL and look for
          the quote in the page text. Across the curated library: {totals.claims} claims, {totals.sourced} sourced,{" "}
          <b className="text-ink">{totals.found}/{totals.sourced} quotes found on their live source</b> (re-run with{" "}
          <code>npm run check-seeds</code>). Agent-generated guides get the same check live, and failures show in red on the guide.
        </p>
        <p className="text-muted">
          <b className="text-ink">The portal probe</b> opens the developer portal without credentials and records where it stops
          (almost always a sign-in wall). That&apos;s the hand-off point: the agent can research, draft and check, but signing
          in, verifying your identity, paying and accepting terms stay with you.
        </p>
      </Panel>

      <Panel className="pb-2 space-y-2 text-sm">
        <h2 className="font-semibold">What we corrected</h2>
        <p className="text-muted">
          Assumptions in our first draft (the answers a model gives from memory) compared with current official sources:
        </p>
        <table className="w-full text-left text-xs">
          <thead className="text-muted">
            <tr><th className="py-1 pr-2">App</th><th className="py-1 pr-2">First-draft assumption</th><th className="py-1">Current, per official source</th></tr>
          </thead>
          <tbody>
            {CORRECTIONS.map(([app, before, after]) => (
              <tr key={app} className="border-t border-line align-top">
                <td className="py-2 pr-2 font-medium">{app}</td>
                <td className="py-2 pr-2 text-muted line-through">{before}</td>
                <td className="py-2">{after}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted">This is why live generation always researches instead of answering from memory.</p>
      </Panel>

      <Panel className="pb-2 space-y-2 text-sm">
        <h2 className="font-semibold">What the checker caught</h2>
        <ul className="space-y-2">
          {CHECKER_FINDINGS.map(([t, d]) => (
            <li key={t}><b>{t}.</b> <span className="text-muted">{d}</span></li>
          ))}
        </ul>
      </Panel>

      <Panel className="pb-2 space-y-2 text-sm">
        <h2 className="font-semibold">Couldn&apos;t verify</h2>
        <ul className="list-disc pl-5 space-y-1 text-muted">
          <li>Real review durations. Providers publish targets; we label community reports as such.</li>
          <li>Xero&apos;s developer docs render client-side, so our fetcher sees a blank page. That&apos;s why Xero isn&apos;t in the curated library, and a live Xero guide will show those claims as unreachable.</li>
          <li>Pages behind a login or bot protection show as “unreachable”, not as false.</li>
          <li>A found quote proves the source says it, not that the guide used it correctly. Claims still need a human read for high-stakes decisions.</li>
        </ul>
      </Panel>
    </div>
  );
}
