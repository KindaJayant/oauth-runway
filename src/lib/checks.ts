import type { Evidence, PortalProbe, QuoteCheck } from "./schema";

/**
 * Deterministic evidence checks — no LLM involved.
 *
 * An LLM verifying an LLM is weak evidence. Instead, for every "sourced" claim we
 * fetch the cited URL ourselves and look for the quoted text on the page. If the
 * quote isn't there, the claim is flagged in the UI, whatever the model said.
 */

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36 oauth-runway-checker";

function normalize(s: string) {
  return s
    .toLowerCase()
    // Drop scripts/styles first: a stray "<" in inline JS would otherwise make the
    // tag regex swallow real page text (found while checking Google's docs).
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/g, " ")
    .replace(/<\/?[a-z][^>]*>/g, " ")
    .replace(/&#x([0-9a-f]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;|&#34;|&ldquo;|&rdquo;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^a-z0-9%$.,'"\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Docs sites localise by IP (Google served Indonesian to our checker). Force English. */
function englishUrl(url: string) {
  try {
    const u = new URL(url);
    if (/(^|\.)google\.com$/.test(u.hostname) && !u.searchParams.has("hl")) u.searchParams.set("hl", "en");
    return u.toString();
  } catch {
    return url;
  }
}

async function fetchText(rawUrl: string, ms = 12000) {
  const url = englishUrl(rawUrl);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,text/plain,*/*",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: ctrl.signal,
      cache: "no-store",
    });
    const text = res.ok ? await res.text() : "";
    return { status: res.status, finalUrl: res.url, text };
  } finally {
    clearTimeout(t);
  }
}

export async function checkQuote(ev: Evidence): Promise<QuoteCheck> {
  const checkedAt = new Date().toISOString();
  if (!ev.url || !ev.quote) return { evidenceId: ev.id, result: "no-quote", checkedAt };
  try {
    const { status, text } = await fetchText(ev.url);
    if (!text) return { evidenceId: ev.id, result: "unreachable", httpStatus: status, checkedAt };
    const page = normalize(text);
    const quote = normalize(ev.quote);
    if (quote.length > 0 && page.includes(quote))
      return { evidenceId: ev.id, result: "found", httpStatus: status, checkedAt };
    // Partial: most 5-word windows of the quote appear on the page (handles
    // light paraphrase, line breaks inside markup, truncated quotes).
    const words = quote.split(" ");
    if (words.length >= 5) {
      let hits = 0;
      let total = 0;
      for (let i = 0; i + 5 <= words.length; i++) {
        total++;
        if (page.includes(words.slice(i, i + 5).join(" "))) hits++;
      }
      if (total > 0 && hits / total >= 0.5)
        return { evidenceId: ev.id, result: "partial", httpStatus: status, checkedAt };
    }
    return { evidenceId: ev.id, result: "not-found", httpStatus: status, checkedAt };
  } catch {
    return { evidenceId: ev.id, result: "unreachable", checkedAt };
  }
}

export async function checkAll(evidence: Evidence[], concurrency = 6): Promise<QuoteCheck[]> {
  const out: QuoteCheck[] = [];
  const queue = [...evidence];
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (queue.length) {
        const ev = queue.shift()!;
        out.push(await checkQuote(ev));
      }
    }),
  );
  return out.sort((a, b) => a.evidenceId.localeCompare(b.evidenceId, undefined, { numeric: true }));
}

/**
 * "Attempt" the setup without credentials: open the developer portal like a
 * browser would and record how far an unauthenticated agent gets. Almost every
 * portal stops at a login wall — that's the hand-off point, and it's worth
 * telling the developer exactly where it is.
 */
export async function probePortal(url: string): Promise<PortalProbe> {
  const checkedAt = new Date().toISOString();
  if (!url) return { url, requiresLogin: null, note: "No portal URL found.", checkedAt };
  try {
    const { status, finalUrl, text } = await fetchText(url);
    const lower = (finalUrl + " " + text.slice(0, 50000)).toLowerCase();
    const loginSignals = [
      "/login",
      "/signin",
      "sign-in",
      "/oauth/authorize",
      "accounts.google.com",
      "login.microsoftonline.com",
      "auth0",
      "sso",
      'type="password"',
      "log in to",
      "sign in to",
    ];
    const redirected = finalUrl && new URL(finalUrl).host !== new URL(url).host;
    const requiresLogin =
      status === 401 || status === 403 || loginSignals.some((s) => lower.includes(s)) || Boolean(redirected);
    let note: string;
    if (status >= 500) note = `Portal returned HTTP ${status}; try again later.`;
    else if (status === 404) note = "Portal URL returned 404 — the guide's link may be stale.";
    else if (requiresLogin)
      note = `Reached the portal (HTTP ${status}) and hit a sign-in wall${
        redirected ? ` at ${new URL(finalUrl).host}` : ""
      }. An agent can't go further without your account — this is where you take over.`;
    else note = `Portal page loaded (HTTP ${status}) without a login wall.`;
    return { url, httpStatus: status, finalUrl, requiresLogin, note, checkedAt };
  } catch (e) {
    return {
      url,
      requiresLogin: null,
      note: `Couldn't reach the portal (${e instanceof Error ? e.name : "error"}).`,
      checkedAt,
    };
  }
}
