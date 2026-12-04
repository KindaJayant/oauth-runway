import type { Guide } from "@/lib/schema";
import { d, composioSetup, CURATED_META } from "./_helpers";

export const shopify: Guide = {
  app: {
    name: "Shopify",
    slug: "shopify",
    website: "https://www.shopify.com",
    category: "E-commerce",
    devPortalUrl: "https://dev.shopify.com/dashboard",
    docsUrl: "https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/authorization-code-grant",
  },
  composio: {
    managedApp: "no",
    note: "No Composio-managed app: you must bring your own. The big early decision is the distribution type, which you can't change later. Custom distribution needs no review but is limited to one store (or one Plus org). Public distribution needs App Store review.",
  },
  verdict: {
    difficulty: "formal-review",
    headline: "Dev stores work right away, and a single merchant can be live the same day with custom distribution. Serving many merchants means App Store review (no published SLA; recent reports run to weeks), plus extra review if you touch customer data.",
    firstConnection: d("30–60 min", 0.5, 1),
    publicLaunch: d("2–6+ weeks", 336, 1008),
  },
  tracks: [
    {
      id: "dev-store",
      label: "Development stores",
      when: "Building and testing",
      handsOn: d("30–60 min", 0.5, 1),
      wait: d("None", 0, 0),
      review: "None, including protected customer data on dev stores",
      limits: "Development stores only.",
      evidenceIds: ["e6"],
    },
    {
      id: "custom",
      label: "Custom distribution",
      when: "One merchant (or stores in one Shopify Plus org)",
      handsOn: d("1–2 hours", 1, 2),
      wait: d("None", 0, 0),
      review: "None",
      limits: "One store or one Plus organization; can't use Shopify billing; can't switch to public later.",
      evidenceIds: ["e2", "e3"],
    },
    {
      id: "public",
      label: "Public (App Store or unlisted)",
      when: "Many merchants install your app",
      handsOn: d("2–5 days", 16, 40),
      wait: d("2–6+ weeks", 336, 1008),
      review: "App Store review (Draft → Submitted → Reviewed → Published) + protected customer data review if needed",
      limits: "$19 one-time registration fee.",
      evidenceIds: ["e2", "e4", "e5", "e6"],
    },
  ],
  steps: [
    { title: "Choose distribution: custom or public", detail: "This is permanent. Pick custom only if you'll never serve more than one merchant (or one Plus org).", owner: "you", trackIds: [], evidenceIds: ["e3"] },
    { title: "Create the app (Shopify CLI or Dev Dashboard)", detail: "New custom apps can no longer be created in the store admin (since 1 Jan 2026). Use the Dev Dashboard or `shopify app init`.", owner: "agent", trackIds: [], evidenceIds: ["e1", "e7"] },
    { title: "Configure redirect URL and scopes", detail: "Add the Composio callback as an allowed redirect URL (exact match). Request only the access scopes you need: customer-data scopes trigger an extra review.", owner: "agent", trackIds: [], evidenceIds: ["e8"] },
    { title: "Install on a development store", detail: "Test end to end through Composio with the shop's subdomain.", owner: "you", trackIds: ["dev-store"], evidenceIds: [] },
    { title: "Request protected customer data access", detail: "Dev Dashboard → Settings → Access requests. Level 1 for customer data without name, address, phone or email; Level 2 to include those, with more security requirements.", owner: "you", trackIds: ["public"], evidenceIds: ["e6"] },
    { title: "Submit for App Store review", detail: "Pay the $19 registration fee, complete the listing and submit. Answer reviewer questions quickly.", owner: "you", trackIds: ["public"], evidenceIds: ["e4", "e5"] },
    { title: "Wait for review", detail: "Shopify publishes no SLA. In Feb 2026 staff acknowledged longer-than-usual review times; developer reports range from about 1 to 4+ weeks.", owner: "provider", trackIds: ["public"], evidenceIds: ["e9"] },
  ],
  requirements: [
    { item: "Shopify Partner / Dev Dashboard account", detail: "Free.", trackIds: [], evidenceIds: ["e1"] },
    { item: "Data protection details", detail: "Needed for Level 1/2 protected customer data.", trackIds: ["public"], evidenceIds: ["e6"] },
    { item: "$19 registration fee", detail: "One-time, for App Store distribution.", trackIds: ["public"], evidenceIds: ["e5"] },
  ],
  blockers: [
    { issue: "Picked custom distribution, now need more merchants", signal: "Can't install on a second store", fix: "Distribution can't be changed. Create a new public app and migrate merchants (they reconnect).", evidenceIds: ["e3"] },
    { issue: "Customer fields come back empty or forbidden", signal: "Access denied on customer name/email/address fields", fix: "Request protected customer data access at the right level, and get it reviewed for public apps.", evidenceIds: ["e6"] },
  ],
  composioSetup: composioSetup("Users also need to provide their shop subdomain (e.g. my-store.myshopify.com)."),
  agentDrafts: [
    { title: "Protected customer data justification", body: "[YOUR APP] reads order and customer data to let merchants ask an AI assistant questions like “which customers reordered this month?”. Level [1/2] is required because [reason]. Data is encrypted at rest and in transit, kept for [N] days, accessible only to [roles], and deleted when the merchant uninstalls (we honor customers/redact webhooks)." },
  ],
  ongoing: ["Keep the protected customer data details accurate. Changes to scopes or data use can trigger re-review."],
  uncertainties: [
    "No official App Store review time. Community reports vary from 5–10 business days historically to ~30 days in 2026.",
  ],
  evidence: [
    { id: "e1", claim: "Apps are created with Shopify CLI or the Dev Dashboard", status: "sourced", sourceType: "official", url: "https://shopify.dev/docs/apps/build/dev-dashboard", quote: "Distribution is still in the Partner Dashboard" },
    { id: "e2", claim: "Custom distribution needs no review; public requires approval", status: "sourced", sourceType: "official", url: "https://shopify.dev/docs/apps/launch/distribution", quote: "Public distribution also requires registering for the Shopify App Store" },
    { id: "e3", claim: "Distribution method can't be changed", status: "sourced", sourceType: "official", url: "https://shopify.dev/docs/apps/launch/distribution", quote: "You can't change the distribution method after you select it" },
    { id: "e4", claim: "Review stages: Draft, Submitted, Reviewed, Published", status: "sourced", sourceType: "official", url: "https://shopify.dev/docs/apps/launch/app-store-review/review-process", quote: "your app changes status: Draft, Submitted, Reviewed, and Published" },
    { id: "e5", claim: "$19 one-time App Store registration fee", status: "sourced", sourceType: "official", url: "https://shopify.dev/docs/apps/launch/distribution/revenue-share", quote: "register with the Shopify App Store for a one-time fee of $19 USD" },
    { id: "e6", claim: "Protected customer data Level 1/2 require review for public apps; dev-store apps don't", status: "sourced", sourceType: "official", url: "https://shopify.dev/docs/apps/launch/protected-customer-data", quote: "You don't need to submit for review" },
    { id: "e7", claim: "Legacy custom apps can't be created in admin after 1 Jan 2026", status: "sourced", sourceType: "official", url: "https://shopify.dev/changelog/posts/legacy-custom-apps-can-t-be-created-after-january-1-2026", quote: "January 1, 2026" },
    { id: "e8", claim: "redirect_uri must exactly match a configured redirect URI", status: "sourced", sourceType: "official", url: "https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/authorization-code-grant", quote: "Must exactly match a redirect URI you've configured" },
    { id: "e9", claim: "Review times longer than usual (Feb 2026 staff post)", status: "inferred", sourceType: "community", url: "", quote: "" },
  ],
  meta: CURATED_META("2026-12-04"),
};
