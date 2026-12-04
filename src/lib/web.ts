/**
 * The agent's own research tools, run on our server.
 *
 * Gemini's built-in Google Search grounding isn't available on the free API tier
 * (it returns 429), so the model gets two plain function tools instead:
 *   - readPage:  fetch a URL, return its readable text and the links on it
 *   - webSearch: optional, Exa search API when EXA_API_KEY is set
 * A side benefit: we see every query and every page, so the UI can show them and
 * the quote checker reads the very same text the model read.
 */

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36";

function decodeEntities(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;|&ensp;|&emsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const stripTags = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

export type SearchResult = { title: string; url: string; snippet: string };

/**
 * Optional: web search via Exa (https://exa.ai), only when EXA_API_KEY is set.
 * Without it the agent browses from official docs by following links.
 * We deliberately don't scrape search engines' HTML pages.
 */
export const searchEnabled = () => Boolean(process.env.EXA_API_KEY);

export async function webSearch(query: string, limit = 8): Promise<SearchResult[]> {
  const res = await fetch("https://api.exa.ai/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": process.env.EXA_API_KEY! },
    body: JSON.stringify({ query, numResults: limit, type: "auto", contents: { highlights: { numSentences: 2 } } }),
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`search failed: HTTP ${res.status}`);
  const data = await res.json();
  return (data.results ?? []).map(
    (r: { title?: string; url: string; publishedDate?: string; highlights?: string[] }) => ({
      title: (r.title ?? "").trim() + (r.publishedDate ? ` (${r.publishedDate.slice(0, 10)})` : ""),
      url: r.url,
      snippet: (r.highlights ?? []).join(" … ").slice(0, 400),
    }),
  );
}

/** Readable text of a page, case and punctuation kept, so quotes can be copied verbatim. */
export function readableText(html: string) {
  let body = html
    .replace(/<(script|style|noscript|svg|head|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  const main = body.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? body.match(/<article[\s\S]*?<\/article>/i)?.[0];
  if (main && main.length > 2000) body = main;
  return decodeEntities(
    body
      .replace(/<(nav|footer|header|aside)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|br)>|<br\s*\/?>/gi, "\n")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

export async function readPage(url: string, maxChars = 14000) {
  const u = new URL(url);
  if (/(^|\.)google\.com$/.test(u.hostname) && !u.searchParams.has("hl")) u.searchParams.set("hl", "en");
  const res = await fetch(u, {
    headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", Accept: "text/html,*/*" },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok) return { url: res.url || url, status: res.status, title: "", text: `HTTP ${res.status}`, links: [] };
  if (!/html|text|json|xml/.test(type)) return { url: res.url, status: res.status, title: "", text: `Unsupported content type ${type}`, links: [] };
  const html = await res.text();
  const title = stripTags(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  let text = /html/.test(type) ? readableText(html) : html;
  const links = /html/.test(type) ? extractLinks(html, res.url) : [];
  if (text.length < 300) text += "\n[Very little text: this page may render client-side or block bots.]";
  return {
    url: res.url,
    status: res.status,
    title,
    text: text.slice(0, maxChars) + (text.length > maxChars ? "\n[...truncated]" : ""),
    links,
  };
}

/** Links on the page, same site only (docs navigation), so the agent can browse onward. */
function extractLinks(html: string, base: string, max = 80) {
  const baseHost = new URL(base).hostname.split(".").slice(-2).join(".");
  const seen = new Set<string>();
  const out: { text: string; url: string }[] = [];
  for (const m of html.matchAll(/<a\s[^>]*href="([^"#]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)) {
    let u: URL;
    try {
      u = new URL(decodeEntities(m[1]), base);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(u.protocol) || !u.hostname.endsWith(baseHost)) continue;
    const href = u.origin + u.pathname;
    const text = stripTags(m[2]).slice(0, 80);
    if (!text || seen.has(href)) continue;
    seen.add(href);
    out.push({ text, url: href });
    if (out.length >= max) break;
  }
  return out;
}
