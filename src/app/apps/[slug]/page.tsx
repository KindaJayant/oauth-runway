import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getGuide } from "@/lib/store";
import { GuideView } from "@/components/GuideView";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/apps/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const g = await getGuide(slug);
  return g
    ? { title: `${g.app.name} OAuth app: setup & approval · Runway`, description: g.verdict.headline }
    : { title: "Not found · Runway" };
}

export default async function GuidePage(props: PageProps<"/apps/[slug]">) {
  const { slug } = await props.params;
  const guide = await getGuide(slug);
  if (!guide) notFound();
  return <GuideView guide={guide} />;
}
