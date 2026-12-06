# Eval results: baseline on lite fallback models (2026-12-04)

Generated 2026-12-04 by `scripts/eval.mts`. Ground truth: the curated, hand-verified guides.

| App | Time | Difficulty | Managed app | Time ranges overlap | Key facts | Quotes found | Sourced claims | Structure |
|---|---|---|---|---|---|---|---|---|
| DocuSign | 138s | ❌ self-serve (truth: light-review) | ✅ no | ❌ 15–30 min / 15–30 min (truth: 20–40 min / 1–3 days) | 1/2 | 4/6 | 6/6 | 7/9 |
| GitHub | 25s | ✅ self-serve | ✅ yes | ✅ 15-30 min / 15-30 min | 1/1 | 3/5 | 5/7 | 7/9 |
| Spotify | 175s | ✅ gated | ✅ no | ✅ 15–30 min / Up to 6 weeks review (gated to organizations with 250k+ MAUs) | 2/2 | 7/10 | 10/11 | 9/9 |

**Totals:** agreement with ground truth 78% (7/9) · key facts 80% (4/5) · quotes found 67% (14/21) · sourced 88% (21/24) · structure 85% (23/27)

## Misses

**DocuSign**
- missing key fact: Production needs a paid account
- structure: 2+ tracks
- structure: Steps for both agent and human
- quote e1: not-found
- quote e3: partial

**GitHub**
- structure: 2+ tracks
- structure: Steps for both agent and human
- quote e1: partial
- quote e2: partial

**Spotify**
- quote e2: not-found
- quote e4: partial
- quote e10: partial
