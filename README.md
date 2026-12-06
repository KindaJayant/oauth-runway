# Runway: how long until your OAuth app is live?

**Live:** https://oauth-runway-blue.vercel.app · **Eval:** [`eval/RESULTS.md`](eval/RESULTS.md) · **Verification log:** [/method](https://oauth-runway-blue.vercel.app/method)

A developer building an AI agent wants their users to connect an app. Sometimes that means registering their own OAuth app with the provider and getting it approved. Runway gives them a guide they can follow and share, and answers the question they actually have: **is this an hour or six weeks, and what will block me?**

- **Library:**
  - **Curated:** 6 hand-verified guides, chosen for very different setup challenges (GitHub, Slack, DocuSign, Shopify, Gmail, Spotify).
  - **Agent-generated:** guides from the live agent, committed to the repo (Notion, HubSpot, …).
- **Live generation:** type any app name or website and an agent investigates it, writes a guide, and code checks the evidence. It takes about 3–8 minutes on free model tiers; most of that is waiting on overloaded free models.
- **Verification log:** `/method` lists what was tested, what's sourced, what we corrected and what we couldn't verify.

## Setup

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY (free); optional EXA_API_KEY, OPENROUTER_API_KEY
npm run dev                  # http://localhost:3000
```

- `npm run check-seeds` re-checks every quote in the curated guides against its live source page and writes `src/data/guides/checks.json`.
- `npx tsx --env-file=.env.local scripts/batch.mts 10` generates guides for the next 10 apps in `scripts/apps-100.txt`, the path to the 100-app library. Then `npx tsx scripts/promote.mts` ships them with the site.
- `npx tsx --env-file=.env.local scripts/eval.mts --generate github spotify` runs the agent on apps that have curated guides and scores it against them (see Eval below).
- **Deploy (Vercel):** set `GEMINI_API_KEY` (plus `EXA_API_KEY` / `OPENROUTER_API_KEY` if you have them). Generated guides need durable storage so their links can be shared: connect a Vercel Blob store (it sets `BLOB_READ_WRITE_TOKEN`; the live site uses a private one). Upstash Redis works too (`UPSTASH_REDIS_REST_URL` / `_TOKEN`). With neither, guides go to `.data/` locally or `/tmp` on Vercel (per instance). The generate route needs up to 300s (`maxDuration`).

## What I learned, and the decisions it led to

1. **"How long" depends on scopes and audience, not on the app.**
   - Gmail takes 30 minutes for a demo, about 2 weeks if the agent only sends mail, and 6+ weeks plus a paid annual security assessment if it reads mail.
   - → Every guide has **tracks** (e.g. testing / internal / public-basic / public-restricted). Picking one filters the steps and recomputes the timeline.

2. **Your work and the provider's wait are different costs.**
   - Four hours of work is a sprint task. Six weeks of review is a product decision.
   - → The guide shows **two clocks** (first connection vs. public launch) and splits each track into *hands-on* and *waiting*.

3. **The first question is whether you need your own app at all.**
   - Composio already has managed apps for many toolkits (GitHub, Gmail, Slack…), but not for others (DocuSign, Shopify, Spotify).
   - → Every guide opens with that answer, and when you'd still want your own app (branding, scopes, rate limits).

4. **You can usually ship something before approval, but the limits matter.**
   - Google: 7-day tokens in Testing. Spotify: 5 Premium users. Slack: unlisted commercial apps limited to 15 messages per minute on history reads.
   - → Each track states its *limits before approval*.

5. **Provider rules change constantly, and model memory is stale.**
   - Assumptions in my first draft were wrong for 6 of 7 providers researched. Examples: DocuSign dropped its 20-call go-live rule (Oct 2025), Spotify cut dev mode to 5 users (Feb 2026), GitHub now allows 10 callback URLs (Aug 2026).
   - → Live generation always researches primary sources. It never answers from memory.

6. **Evidence has to be checkable, not just claimed.**
   - → Every claim is labelled **tested / sourced / inferred**, and sourced claims carry a verbatim quote.
   - → A **non-LLM checker** re-fetches each cited page and looks for the quote. Grading one LLM with another is weak evidence, and string matching against the live page is cheap and honest.
   - → Failures show in red on the guide.

7. **Be explicit about the agent/human boundary.**
   - Each step is tagged *Agent can do*, *You* (login, identity, payment, legal, judgement) or *Waiting on provider*.
   - The agent pre-writes the hardest human artifacts: scope justifications, demo-video shot lists, admin-facing scope rationales.
   - A portal probe records where an unauthenticated agent stops (the sign-in wall). That's the hand-off point.

## How live generation works

`src/lib/agent.ts` is a fixed three-phase pipeline. It's predictable on stage, and every phase streams progress to the UI.

1. **Investigate.** Gemini researches with **tools that run on our server**. It uses `gemini-4-hydrogen` first, then a chain of free Gemini models, then OpenRouter's free models as a last resort.
   - `read_page(url)`: fetches a page and returns its readable text and the same-site links on it, so the model browses docs the way a developer does (many docs sites also publish `/llms.txt`, an index of every page);
   - `web_search(query)`: [Exa](https://exa.ai), only if `EXA_API_KEY` is set, capped at 4 searches per guide (about 1–2¢). Used for recent changes, review times and developer reports.

   It follows a checklist (Composio toolkit page, registration steps, review triggers, what works pre-approval, recent changes, common pitfalls), reads at most 14 pages, and records claim, URL and verbatim quote for each fact.
2. **Compose.** Gemini turns the notes into the guide schema (`src/lib/schema.ts`) via JSON-schema output; zod validates it, with one repair pass. Code then downgrades any "sourced" claim with no URL or quote to "inferred", and anything claiming "tested" (the live generator only reads docs; tested claims come from portal runs like the GitHub one below).
3. **Check.** Plain code fetches every cited URL and searches the page text for the quote (found / partial / not-found / unreachable). It also probes the developer portal for a login wall.

**Why this shape:**
- A fixed workflow instead of an open-ended agent loop. The model decides *what to read*, and code decides *what counts as verified*.
- **Why our own tools instead of Gemini's built-in Google Search:** grounding isn't available on the free API tier (it returns 429). Owning the tools turned out better anyway. We see every query and page, so the UI can stream them. The page budget and search budget are enforced in code. And the checker reads the same kind of text the model quoted from.
- We don't scrape search engines' HTML. Without a search key, the agent still works from official docs, but it can't see forum reports.

## Eval

**Ground truth:** the 6 curated guides. `scripts/eval.mts` runs the agent on the same apps and scores its guide on:

- **Agreement:** difficulty, the Composio managed-app answer, and whether its time ranges overlap the curated ones.
- **Key facts:** rules that changed recently, which stale model memory gets wrong. For example Spotify's 5-user dev mode and 250k-MAU quota, DocuSign's paid go-live, GitHub's 10 callback URLs.
- **Evidence:** share of claims sourced, and quotes found on the live page.
- **Structure:** tracks, both owners present, drafts, no dangling evidence ids, sane ranges.

Results are in [`eval/RESULTS.md`](eval/RESULTS.md), and the raw agent outputs are in `eval/runs/`.

**Results** ([`eval/RESULTS.md`](eval/RESULTS.md)), 6 apps on the main models:

| | Lite fallback models (3 apps, Dec 4) | Main models (6 apps, Dec 6) |
|---|---|---|
| Agreement with ground truth | 78% | **94%** (89% before one ground-truth fix, see below) |
| Recently changed key facts found | 80% | **91%** |
| Quotes found on the live page | 67% | **89%** (95/107) |

What the eval taught me:
- **Model size matters most on the hard parts.**
  - On lite models DocuSign came out "self-serve" and missed the go-live review and the paid account.
  - On the main models it got all of it right: light review, 24–48 hours, paid go-live.
- **Quote fidelity is the first thing to degrade.** Weaker models paraphrase inside quotes or make them up, and the checker catches it. That's why it exists.
- **It caught my own mistake.**
  - The agent rated Slack formal-review, reasoning that an AI agent reading history hits the 1 request/minute cap on unlisted apps.
  - My curated guide said light-review, even though its own headline said the same thing about Marketplace.
  - I fixed the ground truth and disclosed it in the results.

## Evidence summary (curated library)

- 46 sourced claims across 6 guides; **46/46 quotes found on their live source** (as of 2026-12-04).
- Building the checker caught one real misquote from a research agent (GitHub), plus three checker bugs:
  - inline JS swallowing text;
  - Google serving an Indonesian page by IP;
  - HTML entities in apostrophes.
- Weak quotes ("Restricted", "$19") were replaced with full sentences.

**What's not verified:**
- Only GitHub is **tested** (below). Slack and Google steps aren't; `TESTING.md` is the 30-minute walkthrough for them. No approval process was gone through.
- Review durations are provider *targets*. Community-reported waits are labelled as such.
- Some docs render client-side (Xero) or sit behind bot protection; those show as "unreachable", not false.

## Agent attempted setup: GitHub (tested)

On 2026-12-06 an agent (Claude driving a signed-in Chrome) registered a test OAuth app on a personal GitHub account with the Composio v3 callback, then deleted it. What it found:
- **No review, about 1 minute.** The app existed immediately with a Client ID.
- **The docs were behind the UI.** The single "Authorization callback URL" field is now a **Redirect URIs** list (up to 10), each with an **Allow wildcard matching** checkbox that GitHub warns about. The guide now says to leave it off.
- **"Expire user access tokens" is on by default**, so Composio gets refresh tokens.
- **Where the agent stopped:** sign-in was already the user's, and the agent didn't generate a client secret. Secrets stay a human step, so they never pass through the agent.

Those claims are marked `tested` in `src/data/guides/github.ts` and the guide page says who tested it and when. Not tested: connecting a real user through Composio (that needs the secret).

## Limitations / next steps

- **Staleness:** run `check-seeds` on a schedule and flag guides whose quotes disappear (the page changed).
- **Scope calculator:** paste your scopes, get your track (e.g. suggest `gmail.send` instead of `mail.google.com`).
- **Feedback:** let developers report real review times to replace targets with observed distributions.
- **Agent depth:** the GitHub run shows the agent can drive a portal up to the secret. Next: do it per guide with sandbox accounts, stopping at identity, payment and secrets, and re-run it on a schedule to catch UI drift like the Redirect URIs change.
- **Free-tier model limits:** this runs on free tiers by choice.
  - Gemini quotas are per model per day, and models are often overloaded (503). The agent retries, times out hung calls and falls back across models, then to OpenRouter (50 free requests/day).
  - When everything is used up, the site says so plainly and points to the library.
  - On a paid key, runs would take about 2 minutes and could use Gemini's own Google Search.
- **Security:** no credentials are stored or committed; the generate endpoint has no auth or rate limit (fine for a demo, not for production).
