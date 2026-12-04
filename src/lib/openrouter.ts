/**
 * Backup model provider: OpenRouter's free models (OpenAI-compatible API).
 * Used only when every Gemini model is out of free quota. "openrouter/free" routes
 * to a free model that supports the features the request needs (tools, JSON).
 * Free tier: ~50 requests/day per key, so this is a safety net, not the main path.
 */

const URL = "https://openrouter.ai/api/v1/chat/completions";
export const OR_MODEL = "openrouter/free";
export const openRouterEnabled = () => Boolean(process.env.OPENROUTER_API_KEY);

export type OrMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: OrToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };
export type OrToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type OrTool = { type: "function"; function: { name: string; description: string; parameters: object } };

export async function orChat(
  body: { messages: OrMessage[]; tools?: OrTool[]; response_format?: object },
  onRetry?: (msg: string) => void,
): Promise<{ message: { content: string | null; tool_calls?: OrToolCall[] }; model: string }> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "X-Title": "Runway OAuth guides",
      },
      body: JSON.stringify({ model: OR_MODEL, ...body }),
      signal: AbortSignal.timeout(120_000),
    });
    const data = await res.json().catch(() => ({}));
    const message = data.choices?.[0]?.message;
    if (res.ok && message && (message.content || message.tool_calls?.length)) return { message, model: data.model ?? OR_MODEL };
    const msg = data.error?.message ?? data.choices?.[0]?.error?.message ?? (res.ok ? "empty response" : `HTTP ${res.status}`);
    if (res.status === 429 && /per-day|daily|free-models-per-day/i.test(msg)) throw new Error(`OpenRouter free daily limit reached: ${msg}`);
    if ([400, 401, 402, 403].includes(res.status)) throw new Error(`OpenRouter: ${msg}`);
    // Empty answers and provider errors: the free router picks another model on retry.
    onRetry?.(`OpenRouter (${data.model ?? "free model"}): ${String(msg).slice(0, 80)}, retrying`);
    await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
  }
  throw new Error("OpenRouter: still failing after retries");
}
