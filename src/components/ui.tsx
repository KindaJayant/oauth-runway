import { DIFFICULTY_LABEL, type Guide, type QuoteCheck } from "@/lib/schema";

type Difficulty = Guide["verdict"]["difficulty"];

const DIFF_STYLE: Record<Difficulty, string> = {
  "self-serve": "bg-ok/10 text-ok border-ok/30",
  "light-review": "bg-accent/10 text-accent border-accent/30",
  "formal-review": "bg-warn/10 text-warn border-warn/30",
  gated: "bg-bad/10 text-bad border-bad/30",
};

export function DifficultyBadge({ d }: { d: Difficulty }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${DIFF_STYLE[d]}`}>
      {DIFFICULTY_LABEL[d]}
    </span>
  );
}

export const OWNER_META = {
  agent: { label: "Agent can do", icon: "◆", cls: "text-accent bg-accent/10 border-accent/30" },
  you: { label: "You", icon: "●", cls: "text-ink bg-ink/5 border-line" },
  provider: { label: "Waiting on provider", icon: "◷", cls: "text-warn bg-warn/10 border-warn/30" },
} as const;

export function OwnerChip({ owner }: { owner: keyof typeof OWNER_META }) {
  const m = OWNER_META[owner];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium ${m.cls}`}>
      <span aria-hidden>{m.icon}</span>
      {m.label}
    </span>
  );
}

export const CHECK_META: Record<QuoteCheck["result"], { label: string; cls: string }> = {
  found: { label: "Quote found on source", cls: "text-ok" },
  partial: { label: "Quote partly matches source", cls: "text-warn" },
  "not-found": { label: "Quote NOT found on source", cls: "text-bad" },
  unreachable: { label: "Source unreachable by checker", cls: "text-warn" },
  "no-quote": { label: "No quote to check", cls: "text-muted" },
};

export const STATUS_META = {
  tested: { label: "Tested", cls: "bg-ok/10 text-ok border-ok/30", hint: "Performed in the provider's portal" },
  sourced: { label: "Sourced", cls: "bg-accent/10 text-accent border-accent/30", hint: "Backed by a cited source" },
  inferred: { label: "Inferred", cls: "bg-warn/10 text-warn border-warn/30", hint: "Reasoned, not confirmed" },
} as const;

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-line bg-panel ${className}`}>{children}</section>;
}

export function confidence(g: Guide) {
  const total = g.evidence.length;
  const sourced = g.evidence.filter((e) => e.status !== "inferred").length;
  const found = (g.checks ?? []).filter((c) => c.result === "found" || c.result === "partial").length;
  const checked = (g.checks ?? []).filter((c) => c.result !== "no-quote").length;
  return { total, sourced, found, checked };
}
