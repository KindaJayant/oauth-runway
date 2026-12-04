import type { Guide } from "@/lib/schema";
import { d, composioSetup, CURATED_META } from "./_helpers";

export const docusign: Guide = {
  app: {
    name: "DocuSign",
    slug: "docusign",
    website: "https://www.docusign.com",
    category: "E-signature",
    devPortalUrl: "https://developers.docusign.com/",
    docsUrl: "https://developers.docusign.com/platform/configure-app/",
  },
  composio: {
    managedApp: "no",
    note: "No Composio-managed app: you must bring your own integration key. Building and testing are free in DocuSign's demo environment. Production needs a paid DocuSign account and a Go-Live validation.",
  },
  verdict: {
    difficulty: "light-review",
    headline: "Build against the demo environment today. Going live is an in-app validation that's often instant, with manual reviews in 24–48 hours, but production keys must belong to a paid DocuSign account.",
    firstConnection: d("20–40 min", 0.33, 0.67),
    publicLaunch: d("1–3 days", 2, 72),
  },
  tracks: [
    {
      id: "demo",
      label: "Build & test (demo)",
      when: "Developing against account-d.docusign.com",
      handsOn: d("20–40 min", 0.33, 0.67),
      wait: d("None", 0, 0),
      review: "None",
      limits: "Demo environment only; envelopes aren't legally binding.",
      evidenceIds: ["e5"],
    },
    {
      id: "production",
      label: "Production, private integration",
      when: "Your users sign in with their own DocuSign accounts",
      handsOn: d("1–2 hours", 1, 2),
      wait: d("Instant – 48 h", 0, 48),
      review: "Go-Live validation in Apps & Keys: instant approval, manual review, or not allowed",
      limits: "Integration key must belong to a paid or partner production account.",
      evidenceIds: ["e3", "e4", "e6"],
    },
    {
      id: "partner",
      label: "Public / embedded (ISV)",
      when: "You sell DocuSign functionality inside your product to many customers",
      handsOn: d("Days", 8, 40),
      wait: d("Weeks (partner process)", 168, 1008),
      review: "Partner Program; embedded integrations need ISV Embed licensing",
      limits: "Commercial agreement with DocuSign.",
      evidenceIds: ["e7"],
    },
  ],
  steps: [
    { title: "Create a developer (demo) account", detail: "Sign up at developers.docusign.com. You'll work against account-d.docusign.com.", owner: "you", trackIds: [], evidenceIds: ["e5"] },
    { title: "Add an app in Apps & Keys", detail: "The integration key (client ID) is assigned automatically and can't be changed. Apps can't be deleted, so name it properly.", owner: "you", trackIds: [], evidenceIds: ["e1"] },
    { title: "Add a secret and the redirect URI", detail: "Generate a secret key (shown only once). Add the Composio callback as a redirect URI. It must match exactly, and changes take up to 5 minutes to propagate.", owner: "agent", trackIds: [], evidenceIds: ["e1", "e2"] },
    { title: "Connect via Composio in demo", detail: "Point the auth config at the demo auth server (account-d.docusign.com) and run real flows: send an envelope, check its status.", owner: "agent", trackIds: [], evidenceIds: ["e5"] },
    { title: "Run Go-Live from Apps & Keys", detail: "Choose an integration type (this can't be changed once in review), select your paid production account and run validation. Most accounts must complete identity verification first.", owner: "you", trackIds: ["production"], evidenceIds: ["e3", "e6"] },
    { title: "Wait for approval if flagged", detail: "Many integrations are promoted automatically. Manual reviews typically take 24–48 hours.", owner: "provider", trackIds: ["production"], evidenceIds: ["e4"] },
    { title: "Re-add secret and redirect URIs in production", detail: "The key is copied to production, but secrets and redirect URIs aren't. Add them again, then switch Composio to account.docusign.com.", owner: "you", trackIds: ["production"], evidenceIds: ["e6"] },
  ],
  requirements: [
    { item: "Paid DocuSign production account", detail: "Each production integration key must belong to a paid or partner account.", trackIds: ["production"], evidenceIds: ["e3"] },
    { item: "Identity verification", detail: "Required for most accounts before Go-Live.", trackIds: ["production"], evidenceIds: ["e6"] },
  ],
  blockers: [
    { issue: "Works in demo, fails in production", signal: "invalid_client or redirect errors right after Go-Live", fix: "Secrets and redirect URIs aren't copied to production. Re-add them and switch the auth server to account.docusign.com.", evidenceIds: ["e6"] },
    { issue: "Go-Live says 'not allowed'", signal: "Validation result in Apps & Keys", fix: "Usually the wrong integration type or account. Public/embedded use needs the Partner Program.", evidenceIds: ["e7"] },
  ],
  composioSetup: composioSetup("Use account-d.docusign.com while in demo and account.docusign.com after Go-Live."),
  agentDrafts: [
    { title: "Go-Live readiness checklist", body: "☐ Integration type chosen deliberately (can't change later) ☐ Paid production account selected ☐ Identity verification complete ☐ Secret key regenerated in production ☐ Composio callback added as a production redirect URI ☐ Auth config switched to account.docusign.com ☐ One real envelope sent end-to-end" },
  ],
  ongoing: ["None documented beyond keeping the production account paid."],
  uncertainties: [
    "Whether the developer account is free isn't stated in the docs we read (widely reported as free).",
    "Older guides describing a '20 successful API calls' requirement are outdated as of Oct 2025.",
  ],
  evidence: [
    { id: "e1", claim: "Integration key is auto-assigned and can't be changed", status: "sourced", sourceType: "official", url: "https://developers.docusign.com/platform/configure-app/", quote: "automatically assigned an integration key (GUID) value that cannot be changed" },
    { id: "e2", claim: "Redirect URIs must match exactly", status: "sourced", sourceType: "official", url: "https://developers.docusign.com/platform/auth/authcode/authcode-get-token/", quote: "must match exactly" },
    { id: "e3", claim: "Production keys must belong to a paid or partner account", status: "sourced", sourceType: "official", url: "https://developers.docusign.com/docs/esign-rest-api/go-live/", quote: "must belong to a paid or partner production Docusign account" },
    { id: "e4", claim: "Manual reviews typically completed within 24–48 hours", status: "sourced", sourceType: "official", url: "https://developers.docusign.com/platform/go-live/", quote: "typically completed within 24" },
    { id: "e5", claim: "Development happens in the demo environment (account-d)", status: "sourced", sourceType: "official", url: "https://developers.docusign.com/platform/auth/authcode/authcode-get-token/", quote: "account-d.docusign.com" },
    { id: "e6", claim: "Go-Live validation replaced the 20-call rule (Oct 2025); secrets and redirect URIs are not copied", status: "sourced", sourceType: "official", url: "https://community.docusign.com/go-live-70/no-more-20-api-calls-introducing-the-streamlined-integration-go-live-experience-in-apps-keys-25623", quote: "will check if your integration is eligible to go-live" },
    { id: "e7", claim: "Embedded integrations require ISV Embed partner licensing", status: "sourced", sourceType: "official", url: "https://developers.docusign.com/docs/esign-rest-api/go-live/", quote: "you’ll need to be an ISV Embed partner, which requires a special license" },
  ],
  meta: CURATED_META("2026-12-04", [
    { before: "Go-Live requires 20 successful API calls in demo, then a review", after: "Replaced in Oct 2025 by an in-app validation: instant approval, manual review (24–48 h) or not allowed", source: "https://community.docusign.com/go-live-70/no-more-20-api-calls-introducing-the-streamlined-integration-go-live-experience-in-apps-keys-25623" },
  ]),
};
