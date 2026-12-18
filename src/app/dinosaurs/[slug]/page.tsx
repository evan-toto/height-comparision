import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntityDetail } from "@/components/pages/EntityDetail";
import { getEntitiesByCategory, getEntity, hasProfile } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

export function generateStaticParams() {
  return getEntitiesByCategory("dinosaur")
    .filter((e) => e.seo.indexable && e.status === "published")
    .map((e) => ({ slug: e.slug }));
}

export const dynamicParams = false;

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const entity = getEntity(slug);
  if (!entity || !hasProfile(entity)) return { title: "Not found" };
  return buildMetadata({
    title: entity.seo.title,
    description: entity.seo.description,
    path: `/dinosaurs/${entity.slug}`,
    updatedAt: entity.updated_at,
  });
}

export default async function DinosaurPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entity = getEntity(slug);
  if (!entity || entity.category !== "dinosaur" || !hasProfile(entity)) notFound();
  return <EntityDetail entity={entity} />;
}
