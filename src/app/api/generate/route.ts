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
        } else if (!process.env.GEMINI_API_KEY) {
          emit({ type: "error", message: "Server is missing GEMINI_API_KEY." });
        } else {
          await generateGuide(q, emit);
        }
      } catch (err) {
        emit({ type: "error", message: err instanceof Error ? err.message : String(err) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
