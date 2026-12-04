"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Guide } from "@/lib/schema";
import { guideToMarkdown } from "@/lib/markdown";
import { CHECK_META, DifficultyBadge, OwnerChip, Panel, STATUS_META, confidence } from "./ui";

function useLocal<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setV(JSON.parse(raw));
    } catch {}
  }, [key]);
  const set = (next: T) => {
    setV(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };
  return [v, set] as const;
}

export function GuideView({ guide: g }: { guide: Guide }) {
  const [trackId, setTrackId] = useLocal<string>(`runway:${g.app.slug}:track`, g.tracks[0]?.id ?? "");
  const [done, setDone] = useLocal<number[]>(`runway:${g.app.slug}:done`, []);
  const [copied, setCopied] = useState<string | null>(null);
  const track = g.tracks.find((t) => t.id === trackId) ?? g.tracks[0];
  const evById = useMemo(() => Object.fromEntries(g.evidence.map((e) => [e.id, e])), [g]);
  const checkById = useMemo(() => Object.fromEntries((g.checks ?? []).map((c) => [c.evidenceId, c])), [g]);
  const steps = g.steps
    .map((s, i) => ({ ...s, i }))
    .filter((s) => s.trackIds.length === 0 || s.trackIds.includes(track?.id ?? ""));
  const reqs = g.requirements.filter((r) => r.trackIds.length === 0 || r.trackIds.includes(track?.id ?? ""));
  const c = confidence(g);
  const progress = steps.filter((s) => done.includes(s.i)).length;

  const copy = async (what: "md" | "link") => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    await navigator.clipboard.writeText(what === "md" ? guideToMarkdown(g, url) : url);
    setCopied(what);
    setTimeout(() => setCopied(null), 1500);
  };

  const Refs = ({ ids }: { ids: string[] }) =>
    ids.length ? (
      <span className="ml-1 inline-flex gap-1 align-middle">
        {ids.map((id) => {
          const e = evById[id];
          const ck = checkById[id];
          const bad = ck && (ck.result === "not-found" || ck.result === "unreachable");
          return (
            <a
              key={id}
              href={`#${id}`}
              title={e ? `${STATUS_META[e.status].label}: ${e.claim}` : id}
              className={`font-mono text-[10px] rounded px-1 border ${
                !e ? "border-line text-muted" : e.status === "inferred" || bad ? "border-warn/40 text-warn" : "border-accent/30 text-accent"
              }`}
            >
              {id}
            </a>
          );
        })}
      </span>
    ) : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link href="/" className="hover:text-ink">Library</Link>
          <span>/</span>
          <span>{g.app.category}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{g.app.name}</h1>
          <DifficultyBadge d={g.verdict.difficulty} />
        </div>
        <p className="text-lg max-w-3xl">{g.verdict.headline}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <button onClick={() => copy("link")} className="rounded border border-line px-2 py-1 hover:border-accent">
            {copied === "link" ? "Copied ✓" : "Copy link"}
          </button>
          <button onClick={() => copy("md")} className="rounded border border-line px-2 py-1 hover:border-accent">
            {copied === "md" ? "Copied ✓" : "Copy as Markdown (for an issue/PR)"}
          </button>
          <a href={g.app.devPortalUrl} target="_blank" className="rounded border border-line px-2 py-1 hover:border-accent">
            Open developer portal ↗
          </a>
          <a href={g.app.docsUrl} target="_blank" className="rounded border border-line px-2 py-1 hover:border-accent">
            Official docs ↗
          </a>
        </div>
        <TrustLine g={g} c={c} />
      </div>

      {/* Do you even need this? */}
      <Panel className={`p-4 ${g.composio.managedApp === "yes" ? "border-ok/40" : ""}`}>
        <div className="text-xs uppercase tracking-wide text-muted">First: do you need your own app?</div>
        <p className="mt-1 text-sm">
          <b>
            {g.composio.managedApp === "yes"
              ? "Maybe not. Composio has a managed app for this toolkit."
              : g.composio.managedApp === "no"
                ? "Yes. Composio has no managed app for this toolkit."
                : "Unclear whether Composio offers a managed app."}
          </b>{" "}
          {g.composio.note}
        </p>
      </Panel>

      {/* Tracks */}
      <section className="space-y-3">
        <h2 className="font-semibold">How long? It depends on what you&apos;re building</h2>
        <div className="flex flex-wrap gap-2" role="tablist">
          {g.tracks.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === track?.id}
              onClick={() => setTrackId(t.id)}
              className={`rounded-lg border px-3 py-2 text-left text-sm ${
                t.id === track?.id ? "border-accent bg-accent/5" : "border-line hover:border-accent/50"
              }`}
            >
              <div className="font-medium">{t.label}</div>
              <div className="text-xs text-muted">{t.when}</div>
            </button>
          ))}
        </div>
        {track && (
          <Panel className="p-4 grid gap-4 sm:grid-cols-4">
            <Stat label="Your hands-on work" value={track.handsOn.label} />
            <Stat label="Waiting on provider" value={track.wait.label} tone={track.wait.maxHours > 0 ? "warn" : "ok"} />
            <div className="sm:col-span-2 text-sm space-y-1">
              <div>
                <span className="text-muted">Review: </span>
                {track.review}
                <Refs ids={track.evidenceIds} />
              </div>
              <div>
                <span className="text-muted">Before/without approval: </span>
                {track.limits}
              </div>
            </div>
            <Timeline handsOn={track.handsOn.maxHours} wait={track.wait.maxHours} />
          </Panel>
        )}
      </section>

      {/* Steps */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">Steps for “{track?.label}”</h2>
          <span className="text-xs text-muted">
            {progress}/{steps.length} done · saved in this browser
          </span>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted">
          <span className="flex items-center gap-1"><OwnerChip owner="agent" /> an agent can do or draft it</span>
          <span className="flex items-center gap-1"><OwnerChip owner="you" /> needs your login, identity, money or judgement</span>
          <span className="flex items-center gap-1"><OwnerChip owner="provider" /> you wait</span>
        </div>
        <ol className="space-y-2">
          {steps.map((s, n) => {
            const isDone = done.includes(s.i);
            return (
              <li key={s.i}>
                <Panel className={`p-3 flex gap-3 ${isDone ? "opacity-60" : ""}`}>
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => setDone(isDone ? done.filter((x) => x !== s.i) : [...done, s.i])}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                    aria-label={`Mark step ${n + 1} done`}
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm">
                        {n + 1}. {s.title}
                      </span>
                      <OwnerChip owner={s.owner} />
                    </div>
                    <p className="text-sm text-muted">
                      {s.detail}
                      <Refs ids={s.evidenceIds} />
                    </p>
                  </div>
                </Panel>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Composio */}
      <Panel className="p-4 space-y-2">
        <h2 className="font-semibold text-sm">Plugging it into Composio</h2>
        <p className="text-sm">{g.composioSetup.redirectNote}</p>
        <p className="text-sm text-muted">{g.composioSetup.credentials}</p>
        <CopyField value="https://backend.composio.dev/api/v3/toolkits/auth/callback" />
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        {reqs.length > 0 && (
          <Panel className="p-4">
            <h2 className="font-semibold text-sm mb-2">What you&apos;ll need</h2>
            <ul className="space-y-2 text-sm">
              {reqs.map((r, i) => (
                <li key={i}>
                  <b>{r.item}.</b> <span className="text-muted">{r.detail}</span>
                  <Refs ids={r.evidenceIds} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {g.blockers.length > 0 && (
          <Panel className="p-4">
            <h2 className="font-semibold text-sm mb-2">If you get stuck</h2>
            <ul className="space-y-3 text-sm">
              {g.blockers.map((b, i) => (
                <li key={i}>
                  <b>{b.issue}</b>
                  <div className="text-muted">You&apos;ll see: {b.signal}</div>
                  <div>
                    Fix: {b.fix}
                    <Refs ids={b.evidenceIds} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      {g.agentDrafts.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Drafted for you</h2>
          <p className="text-xs text-muted">The agent pre-wrote the text for the hardest human steps. Edit the [PLACEHOLDERS] before you submit.</p>
          <div className="grid gap-3 md:grid-cols-2">
            {g.agentDrafts.map((a, i) => (
              <Panel key={i} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium">{a.title}</div>
                  <CopyButton text={a.body} />
                </div>
                <p className="text-sm text-muted whitespace-pre-wrap">{a.body}</p>
              </Panel>
            ))}
          </div>
        </section>
      )}

      {(g.ongoing.length > 0 || g.uncertainties.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {g.ongoing.length > 0 && (
            <Panel className="p-4">
              <h2 className="font-semibold text-sm mb-2">After launch</h2>
              <ul className="list-disc pl-5 space-y-1 text-sm text-muted">
                {g.ongoing.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            </Panel>
          )}
          {g.uncertainties.length > 0 && (
            <Panel className="p-4 border-warn/40">
              <h2 className="font-semibold text-sm mb-2">Not verified / may change</h2>
              <ul className="list-disc pl-5 space-y-1 text-sm text-muted">
                {g.uncertainties.map((u, i) => <li key={i}>{u}</li>)}
              </ul>
            </Panel>
          )}
        </div>
      )}

      {/* Evidence */}
      <section className="space-y-2" id="evidence">
        <h2 className="font-semibold">Evidence</h2>
        <p className="text-xs text-muted">
          <b>Sourced</b> claims cite a page and a verbatim quote. Our checker re-fetches the page and looks for the quote, with no model involved.{" "}
          <b>Inferred</b> claims are reasoning; treat them as hypotheses. <b>Tested</b> means someone did it in the portal.
        </p>
        <div className="space-y-2">
          {g.evidence.map((e) => {
            const ck = checkById[e.id];
            return (
              <div id={e.id} key={e.id} className="scroll-mt-20 rounded-lg border border-line bg-panel p-3 text-sm target:border-accent">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted">{e.id}</span>
                  <span className={`rounded border px-1.5 text-[11px] ${STATUS_META[e.status].cls}`}>{STATUS_META[e.status].label}</span>
                  <span className="text-[11px] text-muted">{e.sourceType}</span>
                  {ck && <span className={`text-[11px] ${CHECK_META[ck.result].cls}`}>● {CHECK_META[ck.result].label}</span>}
                </div>
                <div className="mt-1">{e.claim}</div>
                {e.quote && <blockquote className="mt-1 border-l-2 border-line pl-2 text-muted italic">“{e.quote}”</blockquote>}
                {e.url && (
                  <a href={e.url} target="_blank" className="mt-1 block text-xs text-accent break-all hover:underline">
                    {e.url}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {g.meta.corrections && g.meta.corrections.length > 0 && (
        <Panel className="p-4">
          <h2 className="font-semibold text-sm mb-2">What older guides (and our first draft) got wrong</h2>
          <ul className="space-y-2 text-sm">
            {g.meta.corrections.map((x, i) => (
              <li key={i}>
                <span className="line-through text-muted">{x.before}</span>
                <div>→ {x.after}</div>
                <a href={x.source} target="_blank" className="text-xs text-accent break-all">{x.source}</a>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {g.probe && (
        <p className="text-xs text-muted">
          Portal probe ({g.probe.checkedAt.slice(0, 10)}): {g.probe.note}
        </p>
      )}
      {g.meta.method === "agent" && (
        <p className="text-xs text-muted">
          Something look off?{" "}
          <Link className="underline" href={`/generate?q=${encodeURIComponent(g.app.name)}&force=1`}>
            Regenerate this guide
          </Link>
          .
        </p>
      )}
    </div>
  );
}

function TrustLine({ g, c }: { g: Guide; c: ReturnType<typeof confidence> }) {
  const date = g.meta.lastVerified ?? g.meta.generatedAt.slice(0, 10);
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <span>
        {g.meta.method === "curated"
          ? "Curated from official docs, quotes machine-checked"
          : `Generated by an agent${g.meta.durationMs ? ` in ${Math.round(g.meta.durationMs / 1000)}s` : ""}`}{" "}
        · {date}
      </span>
      <a href="#evidence" className="hover:text-ink">
        {c.sourced}/{c.total} claims sourced · {c.found}/{c.checked} quotes found on source
      </a>
      <span>{g.uncertainties.length} open questions</span>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "ok" | "warn" }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className={`text-lg font-semibold ${tone === "warn" ? "text-warn" : tone === "ok" ? "text-ok" : ""}`}>{value}</div>
    </div>
  );
}

/** Log-scaled bar so 15 minutes of work and 6 weeks of waiting both stay visible. */
function Timeline({ handsOn, wait }: { handsOn: number; wait: number }) {
  const scale = (h: number) => (h <= 0 ? 0 : Math.log10(h * 4 + 1));
  const a = scale(handsOn);
  const b = scale(wait);
  const total = a + b || 1;
  return (
    <div className="sm:col-span-4">
      <div className="flex h-2 overflow-hidden rounded-full bg-line">
        <div className="bg-accent" style={{ width: `${(a / total) * 100}%` }} />
        <div className="bg-warn/70" style={{ width: `${(b / total) * 100}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        <span>■ your work</span>
        <span>■ waiting (log scale)</span>
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1200);
      }}
      className="text-xs rounded border border-line px-2 py-0.5 hover:border-accent"
    >
      {ok ? "Copied ✓" : "Copy"}
    </button>
  );
}

function CopyField({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 rounded bg-bg border border-line px-2 py-1 text-xs break-all">{value}</code>
      <CopyButton text={value} />
    </div>
  );
}
