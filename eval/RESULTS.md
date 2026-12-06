# Eval results

Generated 2026-12-06 by `scripts/eval.mts`. Ground truth: the curated, hand-verified guides.

| App | Model | Time | Difficulty | Managed app | Time ranges overlap | Key facts | Quotes found | Sourced claims | Structure |
|---|---|---|---|---|---|---|---|---|---|
| DocuSign | 3.8-flash, 3.6-flash | 163s | ✅ light-review | ✅ no | ✅ 15–30 min / 24–48 hours | 2/2 | 19/21 | 21/22 | 9/9 |
| GitHub | 4-hydrogen, 3.8-flash, 3.7-flash | 366s | ✅ self-serve | ✅ yes | ✅ 15–30 min / 15–30 min | 1/1 | 18/18 | 18/18 | 8/9 |
| Gmail | 4-hydrogen, 3.8-flash | 134s | ✅ formal-review | ✅ yes | ✅ 15–30 min / 4–8 weeks | 2/3 | 16/17 | 17/17 | 9/9 |
| Shopify | 3.6-flash, 3.5-flash | 122s | ✅ formal-review | ✅ no | ✅ 15–30 min / 1–2 weeks | 1/1 | 15/16 | 16/16 | 9/9 |
| Slack | 4-hydrogen, 3.8-flash | 497s | ✅ formal-review | ✅ yes | ✅ 15–30 min / 8–12 weeks | 2/2 | 18/24 | 24/24 | 9/9 |
| Spotify | 3.6-flash, 3.5-flash-lite | 31s | ✅ gated | ✅ no | ❌ 15–30 min / Gated by 250k MAU requirement (truth: 10–20 min / Not available to most developers) | 2/2 | 9/11 | 11/11 | 9/9 |

**Totals:** agreement with ground truth 94% (17/18) · key facts 91% (10/11) · quotes found 89% (95/107) · sourced 99% (107/108) · structure 98% (53/54)

## Misses

**DocuSign**
- quote e3: not-found
- quote e12: not-found

**GitHub**
- structure: Steps for both agent and human

**Gmail**
- missing key fact: Testing mode: 100 test users
- quote e12: not-found

**Shopify**
- quote e3: not-found

**Slack**
- quote e1: not-found
- quote e5: partial
- quote e9: not-found
- quote e14: not-found
- quote e19: partial
- quote e21: partial

**Spotify**
- quote e1: partial
- quote e5: partial

## Notes

- **Ground truth was corrected once, after the 2026-12-06 run.** The agent rated Slack formal-review: an AI agent that reads message history hits the 1 request/minute cap on unlisted apps, so real launch means Marketplace review. My curated Slack guide said light-review while its own headline said the same thing about Marketplace, and it mixed two tracks in one launch time, breaking the rule the agent is held to. I fixed the curated guide. Agreement before the fix: 89% (16/18); after: 94% (17/18).
- **Spotify's timing "miss" is a scoring artifact.** Both guides say public launch isn't available without 250k+ MAU, but the curated range is stored as a non-numeric "not available".
- **Models are mixed per run** because free daily quotas run out mid-run; the Model column shows what each guide used. Baseline on lite models only: [RESULTS-lite.md](RESULTS-lite.md) (78% agreement, 67% quotes found).
