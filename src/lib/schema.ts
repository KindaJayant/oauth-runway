import { z } from "zod";

/**
 * The guide schema is the product. Every field answers a question a developer
 * actually has before launching an integration:
 *   - Do I even need my own OAuth app?            -> composio
 *   - How long until it works / until I can launch? -> verdict (two clocks)
 *   - Does that depend on what I'm building?        -> tracks (scopes x audience)
 *   - What do I do, in what order, and who does it? -> steps (owner)
 *   - What will get me rejected?                    -> requirements, blockers
 *   - How sure are you?                             -> evidence (status per claim)
 */

export const Owner = z.enum(["agent", "you", "provider"]);
// agent    = an agent can do or draft this for you (research, copy, checks)
// you      = needs a human: login, identity/business verification, payment, legal
// provider = you are waiting on the provider (review, approval)

export const EvidenceStatus = z.enum(["tested", "sourced", "inferred"]);
// tested   = someone actually performed it in the provider's portal
// sourced  = backed by an official source (url + quote)
// inferred = reasoned from indirect evidence; treat as a hypothesis

export const Duration = z.object({
  label: z.string().describe('Human label, e.g. "15–30 min", "same day", "2–6 weeks"'),
  minHours: z.number().describe("Lower bound in hours (use 0.25 for 15 min)"),
  maxHours: z.number().describe("Upper bound in hours (1 week = 168)"),
});

export const Track = z.object({
  id: z.string().describe("short kebab id, e.g. 'internal', 'public-basic', 'restricted'"),
  label: z.string().describe("Who this track is for, in plain words"),
  when: z.string().describe("The condition that puts a developer on this track (scopes/audience/volume)"),
  handsOn: Duration.describe("Active work by the developer"),
  wait: Duration.describe("Time waiting on the provider (0 if none)"),
  review: z.string().describe("What review/approval applies on this track, or 'None'"),
  limits: z.string().describe("Limits that apply on this track before/without approval, or 'None known'"),
  evidenceIds: z.array(z.string()),
});

export const Step = z.object({
  title: z.string(),
  detail: z.string().describe("Concrete instruction: where to click, what to enter, what to watch for"),
  owner: Owner,
  trackIds: z.array(z.string()).describe("Tracks this step applies to; empty = all tracks"),
  evidenceIds: z.array(z.string()),
});

export const Requirement = z.object({
  item: z.string(),
  detail: z.string(),
  trackIds: z.array(z.string()),
  evidenceIds: z.array(z.string()),
});

export const Blocker = z.object({
  issue: z.string().describe("What goes wrong"),
  signal: z.string().describe("How you'll notice (error text, rejection reason, symptom)"),
  fix: z.string().describe("What to do about it"),
  evidenceIds: z.array(z.string()),
});

export const Evidence = z.object({
  id: z.string().describe("e1, e2, ..."),
  claim: z.string().describe("The specific factual claim this evidence supports"),
  status: EvidenceStatus,
  sourceType: z
    .enum(["official", "third-party", "community", "none"])
    .describe("official = provider's own docs/blog; third-party = vendor/integration platform; community = forum/Reddit/blog anecdote"),
  url: z.string().describe("Source URL; empty string if inferred with no source"),
  quote: z
    .string()
    .describe("Verbatim excerpt (<=25 words) copied exactly from the source page; empty if none"),
});

export const AgentDraft = z.object({
  title: z.string().describe("e.g. 'Scope justification for gmail.readonly'"),
  body: z.string().describe("Ready-to-paste draft text the developer can adapt"),
});

export const GuideCore = z.object({
  app: z.object({
    name: z.string(),
    slug: z.string().describe("lowercase kebab-case"),
    website: z.string(),
    category: z.string(),
    devPortalUrl: z.string().describe("Where the OAuth app is created"),
    docsUrl: z.string().describe("Main OAuth / app-registration doc"),
  }),
  composio: z.object({
    managedApp: z.enum(["yes", "no", "unknown"]).describe(
      "Whether Composio offers a managed OAuth app for this toolkit",
    ),
    note: z.string().describe("What that means for the developer (when they still need their own app)"),
  }),
  verdict: z.object({
    difficulty: z.enum(["self-serve", "light-review", "formal-review", "gated"]),
    headline: z.string().describe("One sentence a developer could repeat to their manager"),
    firstConnection: Duration.describe("Time until the developer's own account/test users can connect"),
    publicLaunch: Duration.describe("Time until any user can connect, on the most common track"),
  }),
  tracks: z.array(Track).describe("2–4 tracks; the answer to 'how long' depends on these"),
  steps: z.array(Step),
  requirements: z.array(Requirement),
  blockers: z.array(Blocker),
  composioSetup: z.object({
    redirectNote: z.string().describe("What redirect/callback URL to register when using Composio"),
    credentials: z.string().describe("What to paste into the Composio auth config"),
  }),
  agentDrafts: z.array(AgentDraft).describe("Artifacts an agent pre-wrote for the human steps"),
  ongoing: z
    .array(z.string())
    .describe("Recurring obligations after launch (annual re-assessment, re-verification on scope change, renewals)"),
  uncertainties: z.array(z.string()).describe("What remains unverified or likely to change"),
  evidence: z.array(Evidence),
});

export type GuideCore = z.infer<typeof GuideCore>;
export type Evidence = z.infer<typeof Evidence>;
export type Track = z.infer<typeof Track>;
export type Step = z.infer<typeof Step>;

/** Result of fetching a cited URL and looking for the quote on the page. */
export type QuoteCheck = {
  evidenceId: string;
  result: "found" | "partial" | "not-found" | "unreachable" | "no-quote";
  httpStatus?: number;
  checkedAt: string;
};

/** Result of probing the developer portal without credentials. */
export type PortalProbe = {
  url: string;
  httpStatus?: number;
  finalUrl?: string;
  requiresLogin: boolean | null;
  note: string;
  checkedAt: string;
};

export type Guide = GuideCore & {
  meta: {
    method: "curated" | "agent";
    generatedAt: string;
    lastVerified?: string;
    model?: string;
    durationMs?: number;
    testedBy?: string;
    corrections?: { before: string; after: string; source: string }[];
  };
  checks?: QuoteCheck[];
  probe?: PortalProbe;
};

export const DIFFICULTY_LABEL: Record<GuideCore["verdict"]["difficulty"], string> = {
  "self-serve": "Self-serve",
  "light-review": "Light review",
  "formal-review": "Formal review",
  gated: "Gated / partner-only",
};
