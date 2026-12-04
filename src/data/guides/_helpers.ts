import type { Guide } from "@/lib/schema";

export const d = (label: string, minHours: number, maxHours: number) => ({ label, minHours, maxHours });

export const COMPOSIO_CALLBACK = "https://backend.composio.dev/api/v3/toolkits/auth/callback";

export const COMPOSIO_CALLBACK_V1 = "https://backend.composio.dev/api/v1/auth-apps/add";

export const composioSetup = (extra = "") => ({
  redirectNote: `Register ${COMPOSIO_CALLBACK} as the redirect / callback URL, and set the same value as oauth_redirect_uri in your Composio auth config. Watch out: Composio's toolkit pages still show the older ${COMPOSIO_CALLBACK_V1}, which remains supported and is some toolkits' default. Either works, but the provider and the auth config must use the same one, or you get redirect_uri_mismatch.${extra ? " " + extra : ""}`,
  credentials:
    "In Composio, create a custom auth config for this toolkit and paste the Client ID, Client Secret and the scopes you requested. Users who already connected through Composio's managed app must reconnect after you switch.",
});

export const CURATED_META = (lastVerified: string, corrections: Guide["meta"]["corrections"] = []) => ({
  method: "curated" as const,
  generatedAt: lastVerified,
  lastVerified,
  corrections,
});
