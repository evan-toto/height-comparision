import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/site";
import { COMPARISONS, ENTITIES, CATEGORY_GROUPS } from "@/lib/data/repository";

const STATIC_PATHS: Array<{ path: string; priority: number }> = [
  { path: "/", priority: 1 },
  { path: "/height-comparison/", priority: 0.95 },
  { path: "/animal-size-comparison/", priority: 0.95 },
  { path: "/height-difference-calculator/", priority: 0.8 },
  { path: "/couple-height-comparison/", priority: 0.7 },
  { path: "/people/", priority: 0.8 },
  { path: "/animals/", priority: 0.8 },
  { path: "/dinosaurs/", priority: 0.8 },
  { path: "/about/", priority: 0.4 },
  { path: "/contact/", priority: 0.4 },
  { path: "/privacy-policy/", priority: 0.3 },
  { path: "/terms/", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map(({ path, priority }) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority,
  }));

  const groupEntries: MetadataRoute.Sitemap = (
    ["person", "animal", "dinosaur"] as const
  ).flatMap((category) =>
    CATEGORY_GROUPS[category].map((group) => ({
      url: absoluteUrl(
        `/${category === "person" ? "people" : category === "animal" ? "animals" : "dinosaurs"}/${group.slug}/`,
      ),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  );

  const entityEntries: MetadataRoute.Sitemap = ENTITIES.filter(
    (e) => e.seo.indexable && e.status === "published",
  ).map((entity) => ({
    url: absoluteUrl(
      `/${entity.category === "person" ? "people" : entity.category === "animal" ? "animals" : "dinosaurs"}/${entity.slug}/`,
    ),
    lastModified: new Date(entity.updated_at),
    changeFrequency: "yearly" as const,
    priority: 0.65,
  }));

  const comparisonEntries: MetadataRoute.Sitemap = COMPARISONS.filter((c) => c.indexable).map(
    (comparison) => ({
      url: absoluteUrl(`/compare/${comparison.slug}/`),
      lastModified: new Date(comparison.updated_at),
      changeFrequency: "yearly" as const,
      priority: 0.7,
    }),
  );

  return [...staticEntries, ...groupEntries, ...entityEntries, ...comparisonEntries];
}
