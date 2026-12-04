import Link from "next/link";
import { listGuides } from "@/lib/store";
import { DifficultyBadge, confidence } from "@/components/ui";
import { GenerateBox } from "@/components/GenerateBox";

export const dynamic = "force-dynamic";

const ORDER = { "self-serve": 0, "light-review": 1, "formal-review": 2, gated: 3 } as const;

export default async function Home() {
  const guides = (await listGuides()).sort(
    (a, b) => ORDER[a.verdict.difficulty] - ORDER[b.verdict.difficulty] || a.app.name.localeCompare(b.app.name),
  );
  return (
    <div className="space-y-12">
      <section className="space-y-5 max-w-2xl">
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
          How long until your OAuth app is live?
        </h1>
        <p className="text-muted">
          Some apps take <span className="mark text-ink">15 minutes</span>. Some take{" "}
          <span className="mark text-ink">six weeks</span> and a security audit. Each guide splits your own work from
          time spent waiting on the provider, shows how both change with your scopes and audience, and links every claim
          to a page we re-check.
        </p>
        <GenerateBox />
      </section>

      <section>
        <div className="flex items-baseline justify-between border-b-2 border-ink pb-2">
          <h2 className="font-semibold">Library</h2>
          <span className="text-xs text-muted">{guides.length} apps, easiest first</span>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-2 font-normal">App</th>
              <th className="py-2 font-normal">What it takes</th>
              <th className="py-2 font-normal">First connection</th>
              <th className="py-2 font-normal">Public launch</th>
              <th className="py-2 font-normal hidden md:table-cell">Quotes checked</th>
              <th className="py-2 font-normal hidden md:table-cell">Written by</th>
            </tr>
          </thead>
          <tbody>
            {guides.map((g) => {
              const c = confidence(g);
              return (
                <tr key={g.app.slug} className="border-t border-line hover:bg-panel align-top">
                  <td className="py-3 pr-3">
                    <Link href={`/apps/${g.app.slug}`} className="font-medium link">
                      {g.app.name}
                    </Link>
                    <div className="text-xs text-muted">{g.app.category}</div>
                  </td>
                  <td className="py-3 pr-3"><DifficultyBadge d={g.verdict.difficulty} /></td>
                  <td className="py-3 pr-3 font-mono text-[13px]">{g.verdict.firstConnection.label}</td>
                  <td className="py-3 pr-3 font-mono text-[13px] max-w-56">{g.verdict.publicLaunch.label}</td>
                  <td className="py-3 pr-3 font-mono text-[13px] hidden md:table-cell">
                    {c.found}/{c.checked}
                  </td>
                  <td className="py-3 text-xs text-muted hidden md:table-cell">
                    {g.meta.method === "curated" ? "researched by hand" : "the agent"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
