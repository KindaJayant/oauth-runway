"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AgentEvent } from "@/lib/agent";
import { CHECK_META, Panel } from "./ui";

const PHASES = [
  { id: "investigate", label: "Investigate", hint: "Search and read official docs, changelogs, review guides, forum reports" },
  { id: "compose", label: "Compose", hint: "Turn notes into tracks, steps, blockers and evidence" },
  { id: "check", label: "Check", hint: "Re-fetch every cited page and look for the quote; probe the portal" },
] as const;

export function LiveRun() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") ?? "";
  const force = params.get("force") === "1";
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [phase, setPhase] = useState<string>("investigate");
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (!q || started.current) return;
    started.current = true;
    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 1000);
    (async () => {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q, force }),
        });
        if (!res.body) throw new Error(`HTTP ${res.status}`);
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const e = JSON.parse(line) as AgentEvent;
            setEvents((prev) => [...prev, e]);
            if (e.type === "phase") setPhase(e.phase);
            if (e.type === "error") setError(e.message);
            if (e.type === "done") {
              setSlug(e.slug);
              setTimeout(() => router.push(`/apps/${e.slug}`), 1200);
            }
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        clearInterval(timer);
      }
    })();
  }, [q, force, router]);

  const searches = events.filter((e) => e.type === "search");
  const reads = events.filter((e) => e.type === "read");
  const checks = events.filter((e) => e.type === "check");
  const probe = events.find((e) => e.type === "probe");
  const notes = events.filter((e) => e.type === "note");
  const phaseIdx = PHASES.findIndex((p) => p.id === phase);

  if (!q) return <p className="text-muted">Enter an app name on the home page.</p>;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs text-muted">Live investigation · {elapsed}s</div>
        <h1 className="text-2xl font-semibold tracking-tight">{q}</h1>
      </div>

      <ol className="grid sm:grid-cols-3 gap-2">
        {PHASES.map((p, i) => {
          const state = slug || phase === "done" ? "done" : i < phaseIdx ? "done" : i === phaseIdx ? "active" : "todo";
          return (
            <li
              key={p.id}
              className={`rounded-lg border p-3 text-sm ${
                state === "active" ? "border-accent bg-accent/5" : state === "done" ? "border-ok/40" : "border-line opacity-60"
              }`}
            >
              <div className="font-medium flex items-center gap-2">
                {state === "done" ? <span className="text-ok">✓</span> : state === "active" ? <Spinner /> : <span>○</span>}
                {i + 1}. {p.label}
              </div>
              <div className="text-xs text-muted mt-1">{p.hint}</div>
            </li>
          );
        })}
      </ol>

      {error && (
        <Panel className="pb-2 border-bad/40 text-sm">
          <div className="font-medium text-bad">Generation failed</div>
          <div className="text-muted mt-1">{error}</div>
        </Panel>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel className="pb-2">
          <h2 className="text-sm font-medium mb-2">Searches ({searches.length})</h2>
          <ul className="space-y-1 text-sm">
            {searches.map((e, i) => (
              <li key={i} className="text-muted">
                🔎 {e.type === "search" && e.query}
              </li>
            ))}
            {!searches.length && <li className="text-muted text-xs">Waiting for the first search…</li>}
          </ul>
        </Panel>
        <Panel className="pb-2">
          <h2 className="text-sm font-medium mb-2">Pages read ({reads.length})</h2>
          <ul className="space-y-1 text-xs font-mono break-all">
            {reads.map((e, i) => (
              <li key={i} className="text-muted">
                {e.type === "read" && e.url}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {(checks.length > 0 || probe) && (
        <Panel className="pb-2">
          <h2 className="text-sm font-medium mb-2">Evidence checks (done by code, not the model)</h2>
          {probe && probe.type === "probe" && <p className="text-sm mb-3">🚪 {probe.note}</p>}
          <ul className="space-y-1 text-xs">
            {checks.map((e, i) =>
              e.type === "check" ? (
                <li key={i} className="flex gap-2">
                  <span className="font-mono text-muted w-8">{e.evidenceId}</span>
                  <span className={CHECK_META[e.result as keyof typeof CHECK_META]?.cls}>
                    {CHECK_META[e.result as keyof typeof CHECK_META]?.label ?? e.result}
                  </span>
                  <span className="text-muted truncate">{e.url}</span>
                </li>
              ) : null,
            )}
          </ul>
        </Panel>
      )}

      {notes.map((n, i) => (
        <p key={i} className="text-xs text-muted">
          {n.type === "note" && n.text}
        </p>
      ))}
      {slug && <p className="text-sm text-ok">Guide ready. Opening…</p>}
    </div>
  );
}

function Spinner() {
  return <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-accent border-t-transparent" />;
}
