import type { Guide } from "@/lib/schema";
import { d, composioSetup, CURATED_META } from "./_helpers";

export const spotify: Guide = {
  app: {
    name: "Spotify",
    slug: "spotify",
    website: "https://www.spotify.com",
    category: "Media",
    devPortalUrl: "https://developer.spotify.com/dashboard",
    docsUrl: "https://developer.spotify.com/documentation/web-api/concepts/apps",
  },
  composio: {
    managedApp: "no",
    note: "No Composio-managed app: you must bring your own. The real problem is Spotify's policy, not setup: individual developers are limited to 5 allowlisted users, and wider access is only for registered businesses with 250k+ monthly active users.",
  },
  verdict: {
    difficulty: "gated",
    headline: "Setup takes 10 minutes, but you can serve only 5 hand-picked Spotify Premium users. Public launch is only for organizations with 250k+ MAU, after a review of up to 6 weeks. Most AI-agent products can't ship this integration publicly.",
    firstConnection: d("10–20 min", 0.17, 0.33),
    publicLaunch: d("Not available to most developers", 1008, 1008),
  },
  tracks: [
    {
      id: "dev-mode",
      label: "Development mode",
      when: "You and up to 5 allowlisted users",
      handsOn: d("10–20 min", 0.17, 0.33),
      wait: d("None", 0, 0),
      review: "None",
      limits: "Up to 5 users added by email; requires Spotify Premium; one Development Mode client ID per developer; reduced endpoint access.",
      evidenceIds: ["e3", "e4"],
    },
    {
      id: "extended",
      label: "Extended Quota Mode",
      when: "Registered business, launched service, 250k+ MAU",
      handsOn: d("Days", 8, 24),
      wait: d("Up to 6 weeks", 168, 1008),
      review: "Business review by Spotify (organizations only since 15 May 2025)",
      limits: "Must meet commercial-viability and market criteria.",
      evidenceIds: ["e5", "e6"],
    },
  ],
  steps: [
    { title: "Check you're eligible before building", detail: "If your product needs more than 5 users and your company doesn't have 250k+ MAU, a Spotify integration can't launch publicly. Decide this first.", owner: "agent", trackIds: [], evidenceIds: ["e5"] },
    { title: "Create the app in the Developer Dashboard", detail: "Create an App: name, description, accept the Developer Terms. Dev Mode now requires a Premium account.", owner: "you", trackIds: [], evidenceIds: ["e1", "e4"] },
    { title: "Add the redirect URI", detail: "Add the Composio callback (HTTPS). For local testing, use 127.0.0.1 or [::1]: 'localhost' isn't allowed.", owner: "agent", trackIds: [], evidenceIds: ["e2"] },
    { title: "Allowlist your users", detail: "Under Users Management, add up to 5 users by email. Anyone else gets a 403.", owner: "you", trackIds: ["dev-mode"], evidenceIds: ["e3"] },
    { title: "Apply for Extended Quota (businesses only)", detail: "Apply from a company email with proof of a registered business, a launched service and 250k+ MAU.", owner: "you", trackIds: ["extended"], evidenceIds: ["e5"] },
    { title: "Wait for Spotify's review", detail: "Up to six weeks.", owner: "provider", trackIds: ["extended"], evidenceIds: ["e6"] },
  ],
  requirements: [
    { item: "Spotify Premium (Dev Mode)", detail: "Required for Development Mode since Feb–Mar 2026.", trackIds: ["dev-mode"], evidenceIds: ["e4"] },
    { item: "Registered organization with 250k+ MAU", detail: "Required for Extended Quota.", trackIds: ["extended"], evidenceIds: ["e5"] },
  ],
  blockers: [
    { issue: "Users get 403s", signal: "403 for any account not on the allowlist", fix: "Add them under Users Management (max 5), or qualify for Extended Quota.", evidenceIds: ["e3"] },
    { issue: "INVALID_CLIENT: Invalid redirect URI", signal: "Error on the authorize page", fix: "Use HTTPS or a loopback IP (127.0.0.1); 'localhost' was disallowed in 2025.", evidenceIds: ["e2"] },
  ],
  composioSetup: composioSetup(),
  agentDrafts: [
    { title: "Note for your product roadmap", body: "Spotify integration status: available to at most 5 named Premium users per developer account. Public availability needs Spotify Extended Quota (registered business with ≥250k MAU, review up to 6 weeks). Recommend: ship as an internal or beta-only feature, or deprioritize." },
  ],
  ongoing: ["Spotify has tightened access twice since 2025, so recheck the quota-modes page before relying on it."],
  uncertainties: [
    "Spotify's apps page still mentions 25 apps per account, which conflicts with the Feb 2026 one-client-ID rule. Treat it as stale.",
    "Whether the postponed endpoint cuts for existing Dev Mode apps are still postponed.",
  ],
  evidence: [
    { id: "e1", claim: "Apps are created in the Developer Dashboard", status: "sourced", sourceType: "official", url: "https://developer.spotify.com/documentation/web-api/concepts/apps", quote: "go to your Dashboard and click on the Create an App button" },
    { id: "e2", claim: "HTTPS required except loopback; localhost not allowed", status: "sourced", sourceType: "official", url: "https://developer.spotify.com/documentation/web-api/concepts/redirect_uri", quote: "is not allowed" },
    { id: "e3", claim: "Development mode: up to 5 authenticated users", status: "sourced", sourceType: "official", url: "https://developer.spotify.com/documentation/web-api/concepts/quota-modes", quote: "5 authenticated Spotify users" },
    { id: "e4", claim: "Dev Mode requires Premium and one Dev Mode client ID (Feb 2026)", status: "sourced", sourceType: "official", url: "https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security", quote: "Development Mode use will require a Spotify Premium account" },
    { id: "e5", claim: "Since 15 May 2025 Extended Quota is for organizations with at least 250k MAUs", status: "sourced", sourceType: "official", url: "https://developer.spotify.com/documentation/web-api/concepts/quota-modes", quote: "at least 250k MAUs" },
    { id: "e6", claim: "Extended Quota review can take up to six weeks", status: "sourced", sourceType: "official", url: "https://developer.spotify.com/documentation/web-api/concepts/quota-modes", quote: "This review process can take up to six weeks" },
  ],
  meta: CURATED_META("2026-12-04", [
    { before: "Development mode allows 25 users; anyone can apply for Extended Quota", after: "5 users, Premium-only (Feb 2026); Extended Quota is for organizations with 250k+ MAU (May 2025)", source: "https://developer.spotify.com/documentation/web-api/concepts/quota-modes" },
  ]),
};
