"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const EXAMPLES = ["Notion", "HubSpot", "Zoom", "Xero", "linear.app"];

export function GenerateBox() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const go = (v: string) => {
    const s = v.trim();
    if (s) router.push(`/generate?q=${encodeURIComponent(s)}`);
  };
  return (
    <div className="max-w-2xl space-y-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        className="flex gap-2"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="App name or website, e.g. Notion or intercom.com"
          className="flex-1 rounded-lg border border-line bg-panel px-3 py-2.5 text-sm outline-none focus:border-accent"
          aria-label="App name or website"
        />
        <button className="rounded-lg bg-accent px-4 text-sm font-medium text-white disabled:opacity-50" disabled={!q.trim()}>
          Get guide
        </button>
      </form>
      <div className="text-xs text-muted flex flex-wrap gap-2 items-center">
        Not in the library? An agent will investigate it live (about 1–3 min). Try:
        {EXAMPLES.map((e) => (
          <button key={e} onClick={() => go(e)} className="underline decoration-dotted hover:text-ink">
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
