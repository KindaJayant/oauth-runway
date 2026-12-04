import Link from "next/link";
import { listGuides } from "@/lib/store";
import { DifficultyBadge, Panel, confidence } from "@/components/ui";
import { GenerateBox } from "@/components/GenerateBox";

export const dynamic = "force-dynamic";

const ORDER = { "self-serve": 0, "light-review": 1, "formal-review": 2, gated: 3 } as const;

export default async function Home() {
  const guides = (await listGuides()).sort(
    (a, b) => ORDER[a.verdict.difficulty] - ORDER[b.verdict.difficulty] || a.app.name.localeCompare(b.app.name),
  );
  return (
    <div className="space-y-10">
      <section className="space-y-4 pt-4">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight max-w-2xl">
          Will your OAuth app take an hour, or six weeks?
        </h1>
        <p className="text-muted max-w-2xl">
          To let your agent&apos;s users connect an app, you often have to register your own OAuth app with the
          provider and get it approved. Each guide splits <b className="text-ink">your work</b> from{" "}
          <b className="text-ink">waiting on the provider</b>, shows how both change with your scopes and audience,
          and links every claim to a source we re-check.
        </p>
        <GenerateBox />
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Library</h2>
          <span className="text-xs text-muted">{guides.length} guides · sorted easiest → hardest</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {guides.map((g) => {
            const c = confidence(g);
            return (
              <Link key={g.app.slug} href={`/apps/${g.app.slug}`} className="group">
                <Panel className="p-4 h-full transition group-hover:border-accent/50">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium">{g.app.name}</div>
                    <DifficultyBadge d={g.verdict.difficulty} />
                  </div>
                  <p className="mt-2 text-sm text-muted line-clamp-2">{g.verdict.headline}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-muted">First connection</dt>
                      <dd className="font-medium">{g.verdict.firstConnection.label}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Public launch</dt>
                      <dd className="font-medium">{g.verdict.publicLaunch.label}</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                    <span>{g.meta.method === "curated" ? "Curated" : "Agent-generated"}</span>
                    <span>
                      {c.found}/{c.checked} quotes verified on source
                    </span>
                    <span>Composio managed app: {g.composio.managedApp}</span>
                  </div>
                </Panel>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
