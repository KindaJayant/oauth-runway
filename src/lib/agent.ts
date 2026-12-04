import { GoogleGenAI, type Content, type FunctionDeclaration, type Part } from "@google/genai";
import { z } from "zod";
import { GuideCore, type Guide } from "./schema";
import { checkAll, probePortal } from "./checks";
import { saveGenerated, slugify } from "./store";
import { readPage, searchEnabled, webSearch } from "./web";
import { openRouterEnabled, orChat, type OrMessage, type OrTool } from "./openrouter";

/**
 * Live guide generation. A code-orchestrated pipeline, not a free-roaming agent:
 *
 *   1. Investigate  — Gemini browses primary sources with our own tools (read_page,
 *                     optional web_search) and writes evidence notes.
 *   2. Compose      — Gemini turns the notes into the guide schema (JSON schema output,
 *                     then validated with zod; one repair pass if it doesn't validate).
 *   3. Check        — plain code re-fetches every cited page and looks for the quote,
 *                     and probes the developer portal to find the login wall.
 *
 * Phases are fixed so a run is predictable and every phase streams progress to the UI.
 * The model decides *what to read*; code decides *what counts as verified*.
 */

/** Tried in order. Free-tier quotas are per model, so a long list keeps the demo alive. */
const MODELS = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
/** Models whose daily quota ran out, skipped until this time (per server instance). */
const exhaustedUntil = new Map<string, number>();
const MAX_PAGES = 14;
const CALL_TIMEOUT_MS = 90_000;
/** Exa credits are limited: a few targeted searches per guide (~1–2¢), the rest is reading. */
const MAX_SEARCHES = 4;
const COMPOSIO_CALLBACK = "https://backend.composio.dev/api/v3/toolkits/auth/callback";

export type AgentEvent =
  | { type: "phase"; phase: "investigate" | "compose" | "check" | "done"; label: string }
  | { type: "search"; query: string }
  | { type: "read"; url: string }
  | { type: "note"; text: string }
  | { type: "check"; evidenceId: string; result: string; url: string }
  | { type: "probe"; note: string }
  | { type: "done"; slug: string }
  | { type: "error"; message: string };

const INVESTIGATE_SYSTEM = (withSearch: boolean) => `You are an integrations researcher. A developer building an AI agent with Composio wants their users to connect a third-party app via OAuth, using their OWN OAuth app (client ID/secret) registered with the provider. Find out what it really takes to create that OAuth app and get it approved for production, from current, primary sources.

How to research:
- You have a read_page tool that returns a page's text and the links on it.${withSearch ? ` You also have web_search (at most ${MAX_SEARCHES} searches: use them for recent changes, review times and developer reports, not to find docs you can reach by links).` : " You do NOT have web search: start from official URLs you are confident exist and navigate by following links on the pages you read, the way a developer browses docs."}
- Good starting points: the provider's developer docs home and OAuth/authorization page (e.g. developers.<domain>, <domain>/developers, docs.<domain>), its changelog, and https://docs.composio.dev/toolkits/<slug> (try the app name lowercased). Many docs sites publish /llms.txt, an index of every page: use it to find the right pages fast.
- If a URL fails (404, very little text), try a link from a page that worked instead of guessing more URLs.
- Read at most ${MAX_PAGES} pages. Don't read the same page twice. Prefer specific pages (app review, marketplace listing, publishing, scopes, rate limits) over home pages.

Cover, in this order:
1. Provider, developer portal URL (where the OAuth app is created) and main OAuth docs page.
2. Composio: whether it offers a managed OAuth app for this toolkit, and any notes.
3. Steps to register the OAuth app: portal path, required fields, redirect URI rules (HTTPS, localhost, exact match, count limits), scopes model.
4. Review/approval: what triggers it (scopes, public distribution, user count, marketplace listing), what's required (verified domain, privacy policy, demo video, business entity, paid plan, security assessment, partner program), published review times, recurring obligations.
5. What works BEFORE approval (dev/test mode, user caps, token expiry, rate limits).
6. Recent changes (changelog) that invalidate older guides. Prefer the newest official statement; note conflicts.
7. Anything a developer commonly gets stuck on that the docs warn about.

Rules:
- For every important fact record: the claim, the URL, and a VERBATIM quote (one sentence or phrase, <=30 words) copied character-for-character from the page text you were given. Never paraphrase inside quotes, never quote from memory. If you have no quote, write "no quote".
- Never invent durations. If no source gives a time, write "no published time".
- Facts you know but did not read on a page this session go under "Unverified background", never as sourced facts.

Output: concise plain-text notes grouped by the 7 headings, each fact as: FACT | URL | "quote" | official/third-party/community. End with "Open questions:" listing what you could not resolve.`;

const COMPOSE_SYSTEM = `You turn research notes into a setup guide for a developer who must create their own OAuth app for a provider and get it approved, to use with Composio. Write for a busy developer: concrete, specific, no filler, no marketing.

Product rules:
- "How long" always depends on what the developer is building. Model this as 2–4 tracks (e.g. "Just you / internal team", "Public, basic scopes", "Public, sensitive/restricted scopes", "Marketplace listing"). For each track give hands-on effort and waiting time separately, the review that applies, and the limits before approval.
- verdict.firstConnection = time until the developer's own account can connect. verdict.publicLaunch = ONE range: time until an AI-agent product can serve real customers at scale. If the no-review path has a cap a real product will outgrow (e.g. 25 installs, 5 users, 100 test users, 7-day tokens), publicLaunch is the time to remove that cap, and the headline must name the cap. Never combine two tracks in one label; the tracks carry the alternatives.
- difficulty follows publicLaunch's track: e.g. if scaling past a cap needs a marketplace/human review, that is formal-review, not self-serve.
- difficulty levels: self-serve (no review), light-review (automated or <1 week), formal-review (human review, weeks), gated (business/partner/paid/MAU requirements most developers can't meet).
- steps: in order. owner = "agent" when an agent can do or draft it (look up, check a URL, write justification text, prepare config), "you" when it needs the developer's login, identity, payment, legal sign-off or a judgement call, "provider" for waiting on review.
- Composio: the recommended redirect URI is ${COMPOSIO_CALLBACK}, set as the provider's callback AND as oauth_redirect_uri in the Composio auth config. Composio's toolkit pages still show the older https://backend.composio.dev/api/v1/auth-apps/add, which remains supported and is some toolkits' default: say that either works but both sides must match exactly, or the provider returns redirect_uri_mismatch. Credentials go into a custom auth config in Composio (Client ID, Client Secret, scopes). Switching an existing app from Composio's managed app to your own requires existing users to reconnect. docs.composio.dev is an official source (Composio's own docs).
- agentDrafts: write 1–3 ready-to-paste artifacts for the hardest human steps (e.g. scope justification text, app description for the consent screen, demo-video shot list, review submission notes). Mark placeholders like [YOUR APP].
- evidence: one entry per important claim. status "sourced" only with a URL and a verbatim quote copied from the notes; "inferred" when you reasoned it; never "tested" (nothing was performed in a portal). Reference evidence ids from tracks/steps/requirements/blockers.
- uncertainties: list what you couldn't verify, conflicts between sources, and anything that changes often.
- Do not include facts that are not in the notes unless they are common knowledge about OAuth; mark those inferred.`;


type Call = Parameters<GoogleGenAI["models"]["generateContent"]>[0];

/** Free-tier Gemini returns 503 (overloaded) and 429 (rate limit) often: retry, then fall back. */
/** Thrown when every model in the chain is out of quota, overloaded or timing out. */
class CapacityError extends Error {}
const isCapacityError = (e: unknown) => e instanceof CapacityError;

async function generate(ai: GoogleGenAI, params: Omit<Call, "model">, onRetry?: (msg: string) => void) {
  let lastErr: unknown;
  const available = MODELS.filter((m) => (exhaustedUntil.get(m) ?? 0) < Date.now());
  if (!available.length) throw new CapacityError("All Gemini models are out of free quota.");
  for (const model of available) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        // A hung request once cost a run 4 minutes: cap every call.
        const config = { ...params.config, abortSignal: AbortSignal.timeout(CALL_TIMEOUT_MS) };
        const res = await ai.models.generateContent({ ...params, config, model });
        return { res, model };
      } catch (e) {
        lastErr = e;
        const msg = String((e as Error)?.message ?? e);
        const timedOut = /abort|timeout/i.test(msg) || (e as Error)?.name === "TimeoutError";
        const code = Number(msg.match(/"code":\s*(\d{3})/)?.[1] ?? (e as { status?: number }).status ?? 0);
        // Retired or unavailable to this key: skip it for good.
        if (code === 404) {
          exhaustedUntil.set(model, Number.MAX_SAFE_INTEGER);
          onRetry?.(`${model}: not available to this key, trying next model`);
          break;
        }
        if (!timedOut && ![429, 500, 503, 504].includes(code)) throw e;
        lastErr = new CapacityError(msg.slice(0, 300));
        // Overloaded or hung: one short retry, then move to the next model rather than waiting.
        if (code === 429 && /per day|PerDay/i.test(msg)) {
          exhaustedUntil.set(model, Date.now() + 60 * 60 * 1000);
          onRetry?.(`${model}: free daily quota used up, trying next model`);
          break;
        }
        if (timedOut || code === 503) {
          onRetry?.(`${model}: ${timedOut ? "timed out, trying next model" : attempt === 0 ? "overloaded, retrying" : "overloaded, trying next model"}`);
          if (timedOut) break;
          await new Promise((r) => setTimeout(r, 3000));
          continue;
        }
        const wait = Number(msg.match(/retry in ([\d.]+)s/i)?.[1] ?? 0) * 1000 || 5000;
        if (wait > 40000) break;
        onRetry?.(`${model}: rate limited, waiting ${Math.round(wait / 1000)}s`);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  }
  throw lastErr instanceof CapacityError ? lastErr : new CapacityError(String(lastErr));
}

const READ_PAGE: FunctionDeclaration = {
  name: "read_page",
  description: "Fetch a web page. Returns its title, final URL, readable text (truncated) and the same-site links on it.",
  parametersJsonSchema: {
    type: "object",
    properties: { url: { type: "string", description: "Absolute http(s) URL" } },
    required: ["url"],
  },
};
const WEB_SEARCH: FunctionDeclaration = {
  name: "web_search",
  description: "Search the web. Returns titles, URLs and snippets.",
  parametersJsonSchema: {
    type: "object",
    properties: { query: { type: "string" } },
    required: ["query"],
  },
};

export async function generateGuide(
  query: string,
  emit: (e: AgentEvent) => void,
  opts: { persist?: boolean } = {},
): Promise<Guide> {
  const started = Date.now();
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const withSearch = searchEnabled();
  const note = (text: string) => emit({ type: "note", text });
  const usedModels = new Set<string>();

  // ---- 1. Investigate -------------------------------------------------------
  emit({ type: "phase", phase: "investigate", label: `Investigating “${query}”` });
  const userText = `App to investigate: ${query}\nToday's date: ${new Date().toISOString().slice(0, 10)}`;
  let read = new Set<string>();
  let pages = 0;
  let searches = 0;
  let maxPages = MAX_PAGES;
  let pageChars = 14000;

  /** Runs one tool call for either provider, enforcing budgets in code. */
  const runTool = async (name: string, args: { url?: string; query?: string }): Promise<Record<string, unknown>> => {
    try {
      if (name === "web_search" && args.query) {
        if (searches >= MAX_SEARCHES) return { error: "Search budget used up. Read pages or follow links instead." };
        searches++;
        emit({ type: "search", query: args.query });
        return { results: await webSearch(args.query, 6) };
      }
      if (name === "read_page" && args.url) {
        if (read.has(args.url)) return { error: "Already read this page; use your earlier notes." };
        if (pages >= maxPages) return { error: "Page budget used up. Write your notes now." };
        read.add(args.url);
        pages++;
        emit({ type: "read", url: args.url });
        const p = await readPage(args.url, pageChars);
        return {
          url: p.url,
          status: p.status,
          title: p.title,
          text: p.text,
          links: p.links.slice(0, 60).map((l) => `${l.text} -> ${l.url}`).join("\n"),
        };
      }
      return { error: "Unknown tool or missing argument." };
    } catch (e) {
      return { error: String((e as Error).message ?? e) };
    }
  };
  const toolDecls = withSearch ? [READ_PAGE, WEB_SEARCH] : [READ_PAGE];

  const investigateGemini = async () => {
    const contents: Content[] = [{ role: "user", parts: [{ text: userText }] }];
    for (let turn = 0; turn < maxPages + 4; turn++) {
      const { res, model } = await generate(
        ai,
        {
          contents,
          config: {
            systemInstruction: INVESTIGATE_SYSTEM(withSearch),
            tools: pages < maxPages ? [{ functionDeclarations: toolDecls }] : [],
          },
        },
        note,
      );
      usedModels.add(model);
      const content = res.candidates?.[0]?.content;
      const calls = res.functionCalls ?? [];
      if (!content) throw new Error(`The model returned nothing (finish reason: ${res.candidates?.[0]?.finishReason ?? "unknown"}).`);
      contents.push(content);
      if (!calls.length) return res.text ?? "";
      const responses: Part[] = await Promise.all(
        calls.map(async (c): Promise<Part> => ({
          functionResponse: { id: c.id, name: c.name, response: await runTool(c.name ?? "", (c.args ?? {}) as { url?: string }) },
        })),
      );
      if (pages >= maxPages) responses.push({ text: "Page budget reached. Write your final notes now, without tools." });
      contents.push({ role: "user", parts: responses });
    }
    return "";
  };

  const investigateOpenRouter = async () => {
    // Free models often have smaller context windows: read fewer, shorter pages.
    read = new Set();
    pages = 0;
    searches = 0;
    maxPages = 8;
    pageChars = 6000;
    const tools: OrTool[] = toolDecls.map((d) => ({
      type: "function",
      function: { name: d.name!, description: d.description ?? "", parameters: d.parametersJsonSchema as object },
    }));
    const messages: OrMessage[] = [
      { role: "system", content: INVESTIGATE_SYSTEM(withSearch).replace(`at most ${MAX_PAGES} pages`, `at most ${maxPages} pages`) },
      { role: "user", content: userText },
    ];
    for (let turn = 0; turn < maxPages + 4; turn++) {
      const { message, model } = await orChat({ messages, tools: pages < maxPages ? tools : undefined }, note);
      usedModels.add(`openrouter:${model}`);
      messages.push({ role: "assistant", content: message.content ?? "", tool_calls: message.tool_calls });
      if (!message.tool_calls?.length) return message.content ?? "";
      for (const tc of message.tool_calls) {
        let args = {};
        try {
          args = JSON.parse(tc.function.arguments || "{}");
        } catch {}
        messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(await runTool(tc.function.name, args)) });
      }
      if (pages >= maxPages) messages.push({ role: "user", content: "Page budget reached. Write your final notes now, without tools." });
    }
    return "";
  };

  let useOpenRouter = !process.env.GEMINI_API_KEY;
  let notes = "";
  if (!useOpenRouter) {
    try {
      notes = await investigateGemini();
    } catch (e) {
      if (!openRouterEnabled() || !isCapacityError(e)) throw e;
      note("All Gemini models are out of free quota or overloaded: switching to OpenRouter free models");
      useOpenRouter = true;
    }
  }
  if (useOpenRouter) notes = await investigateOpenRouter();
  if (!notes.trim()) throw new Error("Investigation produced no notes.");
  note(`${searches} searches · read ${pages} pages · notes: ${notes.length.toLocaleString()} characters`);

  // ---- 2. Compose -----------------------------------------------------------
  emit({ type: "phase", phase: "compose", label: "Writing the guide" });
  const schema = z.toJSONSchema(GuideCore, { target: "draft-2020-12" });
  const prompt = `Developer's request: "${query}"\nToday's date: ${new Date().toISOString().slice(0, 10)}\n\nResearch notes:\n${notes}`;
  let core: GuideCore | null = null;
  let lastError = "";
  const history: { role: "user" | "model"; text: string }[] = [{ role: "user", text: prompt }];

  const composeGemini = async () => {
    const { res, model } = await generate(
      ai,
      {
        contents: history.map((h) => ({ role: h.role, parts: [{ text: h.text }] })),
        config: { systemInstruction: COMPOSE_SYSTEM, responseMimeType: "application/json", responseJsonSchema: schema },
      },
      note,
    );
    usedModels.add(model);
    return res.text ?? "";
  };
  const composeOpenRouter = async () => {
    const { message, model } = await orChat(
      {
        messages: [
          { role: "system", content: `${COMPOSE_SYSTEM}\n\nReturn only JSON matching this JSON Schema:\n${JSON.stringify(schema)}` },
          ...history.map((h) => ({ role: h.role === "model" ? ("assistant" as const) : ("user" as const), content: h.text })),
        ],
        response_format: { type: "json_object" },
      },
      note,
    );
    usedModels.add(`openrouter:${model}`);
    return (message.content ?? "").replace(/^```(?:json)?\s*|\s*```$/g, "");
  };

  for (let attempt = 0; attempt < 2 && !core; attempt++) {
    let raw = "";
    if (!useOpenRouter) {
      try {
        raw = await composeGemini();
      } catch (e) {
        if (!openRouterEnabled() || !isCapacityError(e)) throw e;
        note("Gemini out of capacity: composing with OpenRouter free models");
        useOpenRouter = true;
      }
    }
    if (useOpenRouter) raw = await composeOpenRouter();
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      lastError = "Output was not valid JSON.";
    }
    if (parsed !== undefined) {
      const v = GuideCore.safeParse(parsed);
      if (v.success) core = v.data;
      else lastError = z.prettifyError(v.error).slice(0, 3000);
    }
    if (!core) {
      note("Guide didn't match the schema, asking for a fix");
      history.push({ role: "model", text: raw }, { role: "user", text: `That JSON failed validation:\n${lastError}\nReturn the full corrected JSON.` });
    }
  }
  if (!core) throw new Error(`Could not produce a valid guide: ${lastError.slice(0, 300)}`);
  core.app.slug = slugify(core.app.slug || core.app.name || query);
  // Evidence the model marked "sourced" without a URL and quote isn't sourced.
  for (const e of core.evidence) {
    if (e.status === "sourced" && (!e.url || !e.quote)) e.status = "inferred";
    if (e.status === "tested") e.status = "inferred"; // nothing was performed in a portal
  }

  // ---- 3. Check -------------------------------------------------------------
  emit({ type: "phase", phase: "check", label: "Checking every cited quote against its source" });
  const [checks, probe] = await Promise.all([
    checkAll(core.evidence.filter((e) => e.status === "sourced")).then((cs) => {
      for (const c of cs) {
        const ev = core.evidence.find((e) => e.id === c.evidenceId);
        emit({ type: "check", evidenceId: c.evidenceId, result: c.result, url: ev?.url ?? "" });
      }
      return cs;
    }),
    probePortal(core.app.devPortalUrl).then((p) => {
      emit({ type: "probe", note: p.note });
      return p;
    }),
  ]);

  const guide: Guide = {
    ...core,
    meta: {
      method: "agent",
      generatedAt: new Date().toISOString(),
      model: [...usedModels].join(", "),
      durationMs: Date.now() - started,
    },
    checks,
    probe,
  };
  if (opts.persist !== false) await saveGenerated(guide);
  emit({ type: "phase", phase: "done", label: "Guide ready" });
  emit({ type: "done", slug: guide.app.slug });
  return guide;
}
