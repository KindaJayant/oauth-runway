import type { Guide } from "@/lib/schema";
import { d, composioSetup, CURATED_META } from "./_helpers";

export const slack: Guide = {
  app: {
    name: "Slack",
    slug: "slack",
    website: "https://slack.com",
    category: "Communication",
    devPortalUrl: "https://api.slack.com/apps",
    docsUrl: "https://docs.slack.dev/authentication/installing-with-oauth",
  },
  composio: {
    managedApp: "yes",
    note: "Composio offers managed Slack apps. Your own app gives you your name and icon in Slack, but read the rate-limit section first: a non-Marketplace app that reads message history is heavily throttled on new installs.",
  },
  verdict: {
    difficulty: "light-review",
    headline: "Creating an app and installing it in your own workspace takes minutes, and you can distribute to other workspaces without review. But since May 2025, unlisted commercial apps can read only 15 messages per minute, so real history-reading agents need Marketplace approval (up to ~12 weeks).",
    firstConnection: d("15–30 min", 0.25, 0.5),
    publicLaunch: d("Same day (unlisted) – 12 weeks (Marketplace)", 1, 2016),
  },
  tracks: [
    {
      id: "own-workspace",
      label: "Your own workspace",
      when: "Internal tool for one workspace",
      handsOn: d("15–30 min", 0.25, 0.5),
      wait: d("None", 0, 0),
      review: "None",
      limits: "Installs only in the workspace that owns the app. Internal apps keep the normal rate limits.",
      evidenceIds: ["e3", "e6"],
    },
    {
      id: "unlisted",
      label: "Other workspaces, unlisted",
      when: "Pilots and early customers via your own 'Add to Slack' link",
      handsOn: d("1–2 hours", 1, 2),
      wait: d("None", 0, 0),
      review: "None. Activate Public Distribution in the app settings.",
      limits: "On installs since 29 May 2025: conversations.history and conversations.replies are capped at 1 request per minute and 15 messages per request.",
      evidenceIds: ["e4", "e6"],
    },
    {
      id: "marketplace",
      label: "Slack Marketplace",
      when: "Commercial product that reads channels or threads at volume",
      handsOn: d("1–3 days", 8, 24),
      wait: d("2–12 weeks", 336, 2016),
      review: "Preliminary review (up to 10 business days), then functional review (up to 10 weeks for new apps)",
      limits: "Needs 10+ active workspace installs before you can submit.",
      evidenceIds: ["e5", "e7"],
    },
  ],
  steps: [
    { title: "Create the app at api.slack.com/apps", detail: "Create New App, pick a workspace you can install into (ideally a dedicated dev workspace). A manifest lets you version the config in code.", owner: "you", trackIds: [], evidenceIds: ["e8"] },
    { title: "Add the redirect URL and scopes", detail: "Under OAuth & Permissions, add the Composio callback as a Redirect URL (it must be HTTPS). Add bot scopes for actions as the app, and user scopes only if the agent must act as the user.", owner: "agent", trackIds: [], evidenceIds: ["e1", "e2"] },
    { title: "Install to your workspace and connect via Composio", detail: "Copy the Client ID and Client Secret (Basic Information) into a Composio custom auth config, then connect. You'll get a bot token (xoxb-) and, if requested, a user token (xoxp-).", owner: "you", trackIds: [], evidenceIds: ["e2"] },
    { title: "Activate Public Distribution", detail: "Manage Distribution → complete the checklist (HTTPS URLs, no hard-coded tokens) → Activate Public Distribution. Then share your install link.", owner: "you", trackIds: ["unlisted", "marketplace"], evidenceIds: ["e6"] },
    { title: "Check whether the new rate limits break your agent", detail: "If your agent reads channel history or threads, unlisted installs get 1 call/min × 15 messages. Test with realistic volume before promising features to customers.", owner: "agent", trackIds: ["unlisted"], evidenceIds: ["e4"] },
    { title: "Prepare the Marketplace listing", detail: "Public landing page, privacy policy, support page (responses within 2 business days), TLS 1.2+, OAuth state parameter. Reach 10 active workspaces first.", owner: "you", trackIds: ["marketplace"], evidenceIds: ["e5", "e7"] },
    { title: "Wait for Slack's review", detail: "Preliminary review up to 10 business days, then functional review up to 10 weeks for new submissions. Resubmitting puts you back in the queue.", owner: "provider", trackIds: ["marketplace"], evidenceIds: ["e7"] },
  ],
  requirements: [
    { item: "HTTPS redirect URL", detail: "The Composio callback qualifies.", trackIds: [], evidenceIds: ["e1"] },
    { item: "10 active workspaces", detail: "Prerequisite for Marketplace submission.", trackIds: ["marketplace"], evidenceIds: ["e7"] },
    { item: "Privacy policy, landing page, support page", detail: "Required for Marketplace listing.", trackIds: ["marketplace"], evidenceIds: ["e5"] },
  ],
  blockers: [
    { issue: "History reads crawl after launch", signal: "ratelimited errors on conversations.history / replies; only 15 messages per page", fix: "This is the May 2025 policy for non-Marketplace commercial apps. Get Marketplace approval, or design around it (events API, smaller windows).", evidenceIds: ["e4"] },
    { issue: "Customer admin blocks the install", signal: "Users see 'request to install' instead of installing", fix: "Many workspaces require admin approval for apps. Give admins a security one-pager (scopes, data retention).", evidenceIds: [] },
  ],
  composioSetup: composioSetup("Slack requires HTTPS redirect URLs."),
  agentDrafts: [
    { title: "Scope rationale for workspace admins", body: "[YOUR APP] requests: channels:history (read messages in channels it's added to, to answer questions about them), chat:write (post replies when asked), users:read (show names instead of IDs). [YOUR APP] only sees channels where it's been invited, keeps message content for [N] days, and never uses it to train models. Uninstalling removes access immediately." },
  ],
  ongoing: ["Marketplace apps must keep their listing, support SLA and security requirements current. Changes are re-reviewed (up to 6 weeks for published apps)."],
  uncertainties: [
    "Whether installs from before May 2025 will eventually move to the new limits (one unofficial source says March 2026).",
    "The 'Remove hard-coded information' checklist item is confirmed only by third-party docs.",
  ],
  evidence: [
    { id: "e1", claim: "Redirect URLs must use HTTPS", status: "sourced", sourceType: "official", url: "https://docs.slack.dev/authentication/installing-with-oauth", quote: "A Redirect URL must also use HTTPS" },
    { id: "e2", claim: "Bot and user scopes are requested separately", status: "sourced", sourceType: "official", url: "https://docs.slack.dev/authentication/installing-with-oauth", quote: "user scopes should be added as user_scope" },
    { id: "e3", claim: "New apps install only in their own workspace by default", status: "sourced", sourceType: "official", url: "https://docs.slack.dev/distribution", quote: "a newly built Slack app can only be installed in its associated workspace" },
    { id: "e4", claim: "Non-Marketplace commercial apps: conversations.history moved to Tier 1 and limit reduced to 15", status: "sourced", sourceType: "official", url: "https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps", quote: "commercially distributed apps that are not approved for the Slack Marketplace" },
    { id: "e5", claim: "Marketplace requires a privacy policy, support page and landing page", status: "sourced", sourceType: "official", url: "https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements", quote: "All Slack Marketplace apps must include a clear privacy policy" },
    { id: "e6", claim: "Public distribution is activated from Manage Distribution", status: "sourced", sourceType: "official", url: "https://docs.slack.dev/distribution", quote: "Activate Public Distribution" },
    { id: "e7", claim: "Marketplace needs 10+ active workspaces; functional review up to 10 weeks", status: "sourced", sourceType: "official", url: "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide", quote: "up to 10 weeks for new submissions" },
    { id: "e8", claim: "Apps can be configured via manifest / Slack CLI", status: "inferred", sourceType: "official", url: "https://docs.slack.dev/quickstart", quote: "" },
  ],
  meta: CURATED_META("2026-12-04", [
    { before: "Distributing a Slack app requires Marketplace approval", after: "Distribution needs no review. The real constraint is the May 2025 rate limits on unlisted commercial apps.", source: "https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps" },
  ]),
};
