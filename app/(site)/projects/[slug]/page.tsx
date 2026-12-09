import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { archiveBySlug } from "@/lib/archive";
import { PageHero } from "@/components/ui";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = archiveBySlug(slug);
  return { title: entry?.title || "Project", description: entry?.note };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = archiveBySlug(slug);
  if (!entry || entry.kind === "exhibition") notFound();
  return (
    <div className="mx-auto max-w-3xl px-page-x py-12">
      <PageHero kicker={entry.kind === "public" ? "Public project" : "Architectural project"} title={entry.title} text={entry.note} />
      <img src={entry.images[0]?.src} alt={entry.images[0]?.alt || entry.title} className="w-full" />
      <p className="mt-3 text-sm text-stone">{[entry.year, entry.credit ? `Photograph: ${entry.credit}` : null].filter(Boolean).join(" · ")}</p>
    </div>
  );
}
