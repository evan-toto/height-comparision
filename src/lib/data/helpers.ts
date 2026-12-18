import type { Dimension } from "@/types/content";
import { ENTITIES, getValueCm } from "./repository";

export interface RankedEntity {
  slug: string;
  name: string;
  valueCm: number;
}

export function comparativeForDimension(dimension: Dimension, limit = 3): RankedEntity[] {
  return ENTITIES.map((entity) => ({
    slug: entity.slug,
    name: entity.name,
    valueCm: getValueCm(entity, dimension) ?? 0,
  }))
    .filter((row) => row.valueCm > 0 && ENTITIES.find((e) => e.slug === row.slug)?.seo.indexable)
    .sort((a, b) => b.valueCm - a.valueCm)
    .slice(0, limit);
}
