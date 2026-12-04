import type { Guide } from "@/lib/schema";
import { d, composioSetup, CURATED_META } from "./_helpers";

export const github: Guide = {
  app: {
    name: "GitHub",
    slug: "github",
    website: "https://github.com",
    category: "Developer tools",
    devPortalUrl: "https://github.com/settings/applications/new",
    docsUrl: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app",
  },
  composio: {
    managedApp: "yes",
    note: "Composio has a managed GitHub app, so you can ship without registering anything. Register your own when you want your name on the consent screen, your own rate limits, or scopes the managed app doesn't request.",
  },
  verdict: {
    difficulty: "self-serve",
    headline: "No review: you can register an OAuth app and connect in about 10 minutes. The catch is that organizations can block it until an owner approves.",
    firstConnection: d("10–15 min", 0.17, 0.25),
    publicLaunch: d("Same day", 0.17, 4),
  },
  tracks: [
    {
      id: "personal",
      label: "Users' personal repos",
      when: "Your agent acts on repositories the user owns personally",
      handsOn: d("10–15 min", 0.17, 0.25),
      wait: d("None", 0, 0),
      review: "None",
      limits: "Up to 10 tokens per user/app/scope combination; older ones are revoked.",
      evidenceIds: ["e1", "e6"],
    },
    {
      id: "orgs",
      label: "Organization repos",
      when: "Your users need the agent to touch private repos in their company's org",
      handsOn: d("10–15 min", 0.17, 0.25),
      wait: d("Depends on each org owner", 0, 168),
      review: "Each organization's owner must approve your OAuth app (restrictions are on by default for new orgs).",
      limits: "Unapproved OAuth apps get no API access to the org's private resources.",
      evidenceIds: ["e4", "e5"],
    },
  ],
  steps: [
    {
      title: "Decide: OAuth App or GitHub App",
      detail: "GitHub recommends GitHub Apps (granular permissions, not subject to org OAuth policies). Composio's GitHub toolkit uses OAuth, so this guide covers an OAuth App. Pick a GitHub App only if your org-heavy users will block OAuth apps.",
      owner: "you",
      trackIds: [],
      evidenceIds: ["e7"],
    },
    {
      title: "Open Developer settings → OAuth apps → New OAuth App",
      detail: "Sign in to the account or organization that should own the app (an org-owned app survives employee turnover). Go to Settings → Developer settings → OAuth apps → New OAuth App.",
      owner: "you",
      trackIds: [],
      evidenceIds: ["e1"],
    },
    {
      title: "Fill in the four fields",
      detail: "Application name (shown to users), Homepage URL, optional description, and the Authorization callback URL: paste the Composio callback. You can add up to 10 callback URLs, for example a separate one for local development.",
      owner: "agent",
      trackIds: [],
      evidenceIds: ["e1", "e2"],
    },
    {
      title: "Generate a client secret and add it to Composio",
      detail: "Click Generate a new client secret and copy it right away. Create a custom auth config in Composio with the Client ID and secret, and request only the scopes your agent needs (e.g. repo, read:org).",
      owner: "you",
      trackIds: [],
      evidenceIds: [],
    },
    {
      title: "Test with your own account",
      detail: "Connect through Composio and confirm the token works. New apps issue short-lived tokens (8 hours) with refresh tokens by default, so make sure your setup handles refresh. Composio does this for you.",
      owner: "agent",
      trackIds: [],
      evidenceIds: ["e3"],
    },
    {
      title: "Tell org users to request owner approval",
      detail: "If a user's org restricts OAuth apps, they'll see the app as 'requested' and the agent will get 404/permission errors on org repos. Add a line to your onboarding that tells them to request approval from an org owner.",
      owner: "agent",
      trackIds: ["orgs"],
      evidenceIds: ["e4", "e5"],
    },
    {
      title: "Wait for each org owner to approve",
      detail: "There's no GitHub-wide review, but every organization decides on its own. Enterprise customers often take days.",
      owner: "provider",
      trackIds: ["orgs"],
      evidenceIds: ["e5"],
    },
  ],
  requirements: [
    { item: "A GitHub account (2FA enabled)", detail: "Use an organization account for production so the app doesn't belong to one person.", trackIds: [], evidenceIds: [] },
    { item: "Homepage URL", detail: "Any public URL for your product. It isn't reviewed.", trackIds: [], evidenceIds: ["e1"] },
  ],
  blockers: [
    {
      issue: "Org data is invisible to the agent",
      signal: "API calls on an org's private repos fail even though the user has access",
      fix: "The org has OAuth app access restrictions turned on. The user requests approval and an org owner grants it, or you switch to a GitHub App.",
      evidenceIds: ["e4", "e5"],
    },
    {
      issue: "redirect_uri_mismatch",
      signal: "GitHub shows 'The redirect_uri MUST match the registered callback URL'",
      fix: "Without wildcard matching, the redirect must match a registered callback exactly. Paste the Composio callback character for character.",
      evidenceIds: ["e6"],
    },
  ],
  composioSetup: composioSetup(),
  agentDrafts: [
    {
      title: "Onboarding note for users in GitHub organizations",
      body: "Using [YOUR APP] with company repositories? Your GitHub organization may need to approve [YOUR APP] first. After connecting, go to github.com/settings/connections/applications, open [YOUR APP], and click “Request” next to your organization. An org owner will get the request. Until it's approved, [YOUR APP] can only see your personal repositories.",
    },
  ],
  ongoing: ["None from GitHub. Rotate the client secret if it's ever exposed."],
  uncertainties: [
    "GitHub's docs describe registering without any review step. That there's no review is inferred, not quoted.",
    "GitHub Marketplace listing is optional for free apps (paid plans need publisher verification); review times for listings were not researched.",
  ],
  evidence: [
    { id: "e1", claim: "Register via Developer settings with name, homepage URL and callback URL", status: "sourced", sourceType: "official", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app", quote: "type the callback URL of your app. You can enter up to 10 callback URLs" },
    { id: "e2", claim: "OAuth apps can register up to 10 redirect URIs (Aug 2026)", status: "sourced", sourceType: "official", url: "https://github.blog/changelog/2026-08-14-multiple-redirect-uris-and-token-refresh-for-oauth-apps/", quote: "OAuth apps can now register up to 10 redirect URIs" },
    { id: "e3", claim: "Short-lived tokens are on by default for new OAuth apps", status: "sourced", sourceType: "official", url: "https://github.blog/changelog/2026-08-14-multiple-redirect-uris-and-token-refresh-for-oauth-apps/", quote: "Short-lived tokens are enabled by default for all new applications" },
    { id: "e4", claim: "Org OAuth app access restrictions are on by default", status: "sourced", sourceType: "official", url: "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions", quote: "OAuth app access restrictions are enabled by default" },
    { id: "e5", claim: "Unapproved OAuth apps can't access an org's private resources", status: "sourced", sourceType: "official", url: "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions", quote: "API access to private organization resources is not available for unapproved OAuth apps" },
    { id: "e6", claim: "Limit of 10 tokens per user/application/scope", status: "sourced", sourceType: "official", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps", quote: "limit of ten tokens that are issued per user/application/scope combination" },
    { id: "e7", claim: "GitHub prefers GitHub Apps over OAuth apps", status: "sourced", sourceType: "official", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps", quote: "GitHub Apps are preferred over OAuth apps" },
  ],
  meta: CURATED_META("2026-12-04", [
    {
      before: "OAuth apps allow a single callback URL",
      after: "Up to 10 callback URLs since Aug 2026, and new apps get short-lived tokens with refresh by default",
      source: "https://github.blog/changelog/2026-08-14-multiple-redirect-uris-and-token-refresh-for-oauth-apps/",
    },
  ]),
};
