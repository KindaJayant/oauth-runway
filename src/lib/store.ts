import { promises as fs } from "node:fs";
import path from "node:path";
import type { Guide } from "./schema";
import { SEED_GUIDES } from "@/data/guides";
import { LIBRARY_GUIDES } from "@/data/library";
import { get as blobGet, list as blobList, put as blobPut } from "@vercel/blob";

/**
 * Guides come from three places:
 *  - curated guides, hand-verified, committed in src/data/guides
 *  - library guides, agent-generated and committed in src/data/library (scripts/promote.mts)
 *  - generated guides, written at runtime by the live agent
 *
 * Runtime guides need durable storage so their links can be shared:
 *   - Vercel Blob (private) when BLOB_READ_WRITE_TOKEN is set — what the live site uses
 *   - Upstash Redis when UPSTASH_REDIS_REST_URL/TOKEN are set
 *   - else ./.data/generated (local dev) or /tmp on Vercel (not durable)
 */

// Vercel's filesystem is read-only except /tmp (per instance, not durable): fine for a
// demo without Redis, but shareable links only survive while the instance is warm.
const DATA_DIR = process.env.VERCEL ? "/tmp/runway-generated" : path.join(process.cwd(), ".data", "generated");
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const useRedis = !useBlob && Boolean(REDIS_URL && REDIS_TOKEN);
const blobPath = (slug: string) => `guides/${slug}.json`;

async function blobRead(pathname: string): Promise<Guide | null> {
  const r = await blobGet(pathname, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text()) as Guide;
}

async function redis(cmd: (string | number)[]) {
  const res = await fetch(REDIS_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis ${cmd[0]} failed: ${res.status}`);
  return (await res.json()).result;
}

export async function saveGenerated(guide: Guide) {
  const slug = guide.app.slug;
  if (useBlob) {
    await blobPut(blobPath(slug), JSON.stringify(guide), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return;
  }
  if (useRedis) {
    await redis(["SET", `guide:${slug}`, JSON.stringify(guide)]);
    await redis(["SADD", "guides", slug]);
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(path.join(DATA_DIR, `${slug}.json`), JSON.stringify(guide, null, 2));
}

async function listGenerated(): Promise<Guide[]> {
  try {
    if (useBlob) {
      const { blobs } = await blobList({ prefix: "guides/" });
      const out = await Promise.all(blobs.map((b) => blobRead(b.pathname).catch(() => null)));
      return out.filter((g): g is Guide => g !== null);
    }
    if (useRedis) {
      const slugs: string[] = (await redis(["SMEMBERS", "guides"])) ?? [];
      const out = await Promise.all(slugs.map((s) => getGenerated(s)));
      return out.filter((g): g is Guide => g !== null);
    }
    const files = await fs.readdir(DATA_DIR);
    const out = await Promise.all(
      files
        .filter((f) => f.endsWith(".json"))
        .map(async (f) => JSON.parse(await fs.readFile(path.join(DATA_DIR, f), "utf8")) as Guide),
    );
    return out;
  } catch {
    return [];
  }
}

async function getGenerated(slug: string): Promise<Guide | null> {
  try {
    if (useBlob) return await blobRead(blobPath(slug));
    if (useRedis) {
      const raw = await redis(["GET", `guide:${slug}`]);
      return raw ? (JSON.parse(raw) as Guide) : null;
    }
    const raw = await fs.readFile(path.join(DATA_DIR, `${slug}.json`), "utf8");
    return JSON.parse(raw) as Guide;
  } catch {
    return null;
  }
}

const STATIC_GUIDES = [...SEED_GUIDES, ...LIBRARY_GUIDES.filter((g) => !SEED_GUIDES.some((s) => s.app.slug === g.app.slug))];

export async function getGuide(slug: string): Promise<Guide | null> {
  // A fresh runtime regeneration wins over the committed library copy, never over curated.
  const seed = SEED_GUIDES.find((g) => g.app.slug === slug);
  if (seed) return seed;
  return (await getGenerated(slug)) ?? LIBRARY_GUIDES.find((g) => g.app.slug === slug) ?? null;
}

export async function listGuides(): Promise<Guide[]> {
  const generated = await listGenerated();
  const genSlugs = new Set(generated.map((g) => g.app.slug));
  const seedSlugs = new Set(SEED_GUIDES.map((g) => g.app.slug));
  return [
    ...STATIC_GUIDES.filter((g) => seedSlugs.has(g.app.slug) || !genSlugs.has(g.app.slug)),
    ...generated.filter((g) => !seedSlugs.has(g.app.slug)),
  ];
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\.(com|io|dev|co|ai|app|org|net)(\/.*)?$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}
