import type { Dimension } from "@/types/content";

/** The minimum an entity needs for a deep link to seed a comparison. */
export interface LinkableEntity {
  slug: string;
  values: Partial<Record<Dimension, number>>;
}

export interface ResolvedSlug<T> {
  slug: string;
  entity: T;
  valueCm: number;
}

export interface DeeplinkResolution<T> {
  resolved: ResolvedSlug<T>[];
  /** Slugs the link asked for that this dataset cannot serve. */
  missing: string[];
}

/**
 * Deep links look like `?add=tom-cruise,shaquille-o-neal&dim=height`.
 *
 * Callers must surface `missing`: dropping a subject silently makes an indexed
 * or shared link look like a broken page, because the visitor cannot tell that
 * the comparison is incomplete.
 */
export function resolveDeepLink<T extends LinkableEntity>(
  addParam: string,
  entities: T[],
  dimension: Dimension,
  limit: number,
): DeeplinkResolution<T> {
  const slugs = addParam
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, limit);

  const resolved: ResolvedSlug<T>[] = [];
  const missing: string[] = [];

  for (const slug of slugs) {
    const entity = entities.find((candidate) => candidate.slug === slug);
    const valueCm = entity?.values[dimension];
    if (!entity || valueCm === undefined) {
      missing.push(slug);
      continue;
    }
    resolved.push({ slug, entity, valueCm });
  }

  return { resolved, missing };
}

/** Human-readable list of slugs, for the "we could not find …" notice. */
export function describeMissing(missing: string[]): string {
  return missing.map((slug) => `"${slug}"`).join(", ");
}
