import { generateGuide, type AgentEvent } from "@/lib/agent";
import { getGuide, slugify } from "@/lib/store";

export const maxDuration = 300;

/**
 * POST { query } -> NDJSON stream of AgentEvent, one JSON object per line.
 * If a guide for this app already exists, return it immediately unless force=true.
 */
export async function POST(req: Request) {
  const { query, force } = (await req.json().catch(() => ({}))) as { query?: string; force?: boolean };
  const q = (query ?? "").trim().slice(0, 200);
  if (!q) return Response.json({ error: "Missing query" }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: AgentEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        const existing = !force && (await getGuide(slugify(q)));
        if (existing) {
          emit({ type: "note", text: "A guide for this app already exists." });
          emit({ type: "done", slug: existing.app.slug });
        } else if (!process.env.GEMINI_API_KEY && !process.env.OPENROUTER_API_KEY) {
          emit({ type: "error", message: "Server is missing GEMINI_API_KEY." });
        } else {
          await generateGuide(q, emit);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        // This demo runs on free model tiers. Say so plainly instead of showing a raw 429.
        const quota = /quota|daily limit|429|out of capacity|overloaded|CapacityError/i.test(msg) || err?.constructor?.name === "CapacityError";
        emit({
          type: "error",
          message: quota
            ? "The free model quota for this demo is used up for today (it resets daily). Browse the library guides, or run it locally with your own free Gemini key — setup takes two minutes (see the README)."
            : msg,
        });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
