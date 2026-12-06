import { DIFFICULTY_LABEL, type Guide, type QuoteCheck } from "@/lib/schema";

type Difficulty = Guide["verdict"]["difficulty"];

const DIFF_COLOR: Record<Difficulty, string> = {
  "self-serve": "var(--ok)",
  "light-review": "#4d6b8a",
  "formal-review": "var(--warn)",
  gated: "var(--bad)",
};

/** Plain words with a small square, not a pill. */
export function DifficultyBadge({ d, className = "" }: { d: Difficulty; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
      <span aria-hidden className="inline-block h-2 w-2" style={{ background: DIFF_COLOR[d] }} />
      {DIFFICULTY_LABEL[d]}
    </span>
  );
}

export const OWNER_META = {
  agent: { label: "agent", long: "an agent can do or draft it", cls: "bg-mark px-1 text-ink" },
  you: { label: "you", long: "needs your login, identity, money or judgement", cls: "text-ink" },
  provider: { label: "wait", long: "the provider reviews; you wait", cls: "text-warn" },
} as const;

export function OwnerChip({ owner }: { owner: keyof typeof OWNER_META }) {
  const m = OWNER_META[owner];
  return <span className={`font-mono text-xs ${m.cls}`}>{m.label}</span>;
}

export const CHECK_META: Record<QuoteCheck["result"], { label: string; cls: string }> = {
  found: { label: "quote found on the page", cls: "text-ok" },
  partial: { label: "quote partly matches the page", cls: "text-warn" },
  "not-found": { label: "quote NOT on the page", cls: "text-bad" },
  unreachable: { label: "page unreachable by the checker", cls: "text-warn" },
  "no-quote": { label: "no quote to check", cls: "text-muted" },
};

export const STATUS_META = {
  tested: { label: "tested", cls: "text-ok", hint: "Done in the provider's portal" },
  sourced: { label: "sourced", cls: "text-ink", hint: "Backed by a cited page and quote" },
  inferred: { label: "inferred", cls: "text-warn", hint: "Reasoned, not confirmed" },
} as const;

/** A ruled section, not a card. */
export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`border-t border-line pt-4 ${className}`}>{children}</section>;
}

export function confidence(g: Guide) {
  const total = g.evidence.length;
  const tested = g.evidence.filter((e) => e.status === "tested").length;
  const sourced = g.evidence.filter((e) => e.status === "sourced").length;
  const inferred = total - tested - sourced;
  const checks = g.checks ?? [];
  const found = checks.filter((c) => c.result === "found").length;
  const partial = checks.filter((c) => c.result === "partial").length;
  const checked = checks.filter((c) => c.result !== "no-quote").length;
  return { total, tested, sourced, inferred, found, partial, checked };
}
