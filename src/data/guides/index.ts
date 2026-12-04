import type { Guide } from "@/lib/schema";
import { github } from "./github";
import { slack } from "./slack";
import { gmail } from "./gmail";
import { docusign } from "./docusign";
import { shopify } from "./shopify";
import { spotify } from "./spotify";
import checks from "./checks.json";

const raw: Guide[] = [github, slack, docusign, shopify, gmail, spotify];

/** Attach the latest machine quote-checks (written by `npm run check-seeds`). */
export const SEED_GUIDES: Guide[] = raw.map((g) => ({
  ...g,
  checks: (checks as Record<string, Guide["checks"]>)[g.app.slug] ?? [],
}));
