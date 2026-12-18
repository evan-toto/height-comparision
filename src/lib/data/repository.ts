import type {
  Category, ComparisonPreset, Dimension, Entity, LengthUnit, Measurement,
} from "@/types/content";
import peopleRaw from "@/data/entities/people.json";
import animalsRaw from "@/data/entities/animals.json";
import dinosaursRaw from "@/data/entities/dinosaurs.json";
import comparisonsRaw from "@/data/comparisons/featured.json";
import peopleCats from "@/data/categories/people.json";
import animalCats from "@/data/categories/animals.json";
import dinoCats from "@/data/categories/dinosaurs.json";
import type { CategoryGroup } from "@/types/content";

const asEntities = (raw: unknown): Entity[] => raw as Entity[];

export const ENTITIES: Entity[] = [
  ...asEntities(peopleRaw),
  ...asEntities(animalsRaw),
  ...asEntities(dinosaursRaw),
];

export const COMPARISONS: ComparisonPreset[] = comparisonsRaw as ComparisonPreset[];

export const CATEGORY_GROUPS: Record<Category, CategoryGroup[]> = {
  person: peopleCats as CategoryGroup[],
  animal: animalCats as CategoryGroup[],
  dinosaur: dinoCats as CategoryGroup[],
};

const BY_SLUG = new Map(ENTITIES.map((e) => [e.slug, e]));

export function getEntity(slug: string): Entity | undefined {
  return BY_SLUG.get(slug);
}

export function requireEntity(slug: string): Entity {
  const entity = BY_SLUG.get(slug);
  if (!entity) throw new Error(`Unknown entity: ${slug}`);
  return entity;
}

export function getEntitiesByCategory(category: Category): Entity[] {
  return ENTITIES.filter((e) => e.category === category);
}

export function getEntitiesBySubcategory(category: Category, subcategory: string): Entity[] {
  return ENTITIES.filter((e) => e.category === category && e.subcategory === subcategory);
}

export function getPublishedEntities(category: Category): Entity[] {
  return ENTITIES.filter(
    (e) => e.category === category && e.status === "published" && e.seo.indexable,
  );
}

export function hasProfile(entity: Entity): boolean {
  return entity.status === "published" && entity.seo.indexable;
}

export function getComparison(slug: string): ComparisonPreset | undefined {
  return COMPARISONS.find((c) => c.slug === slug);
}

export function getComparisonEntities(slug: string): Entity[] {
  const preset = getComparison(slug);
  if (!preset) return [];
  return preset.subjects.map(requireEntity);
}

export function comparisonsForEntity(slug: string): ComparisonPreset[] {
  return COMPARISONS.filter((c) => c.subjects.includes(slug));
}

export function comparisonsForTool(tool: "people" | "animals", limit = 8): ComparisonPreset[] {
  return COMPARISONS.filter((c) => c.tool === tool).slice(0, limit);
}

const UNIT_FACTOR: Record<string, number> = {
  mm: 0.1, cm: 1, m: 100, in: 2.54, ft: 30.48,
};

/** Every measurement is normalised to centimetres (kg stays kg). */
export function measurementValueCm(m: Measurement): number {
  if (m.unit === "kg") return m.value;
  return m.value * (UNIT_FACTOR[m.unit] ?? 1);
}

export function getMeasurement(entity: Entity, dimension: Dimension): Measurement | undefined {
  return entity.measurements.find((m) => m.dimension === dimension);
}

export function getValueCm(entity: Entity, dimension: Dimension): number | undefined {
  const m = getMeasurement(entity, dimension);
  return m ? measurementValueCm(m) : undefined;
}

export function dimensionsOf(entity: Entity): Dimension[] {
  return entity.measurements.map((m) => m.dimension);
}

export interface ToolEntity {
  slug: string;
  name: string;
  category: Category;
  subcategory: string;
  shape: string;
  values: Partial<Record<Dimension, number>>;
  minMax: Partial<Record<Dimension, [number, number]>>;
}

export function toToolEntity(entity: Entity): ToolEntity {
  const values: Partial<Record<Dimension, number>> = {};
  const minMax: Partial<Record<Dimension, [number, number]>> = {};
  for (const m of entity.measurements) {
    if (m.unit === "kg") continue;
    values[m.dimension] = measurementValueCm(m);
    if (m.min_value !== undefined && m.max_value !== undefined) {
      minMax[m.dimension] = [m.min_value, m.max_value];
    }
  }
  return {
    slug: entity.slug,
    name: entity.name,
    category: entity.category,
    subcategory: entity.subcategory,
    shape: entity.silhouette,
    values,
    minMax,
  };
}

export function toolCatalogue(
  categories: Category[],
  dimensions: Dimension[],
): ToolEntity[] {
  return ENTITIES.filter((e) => categories.includes(e.category))
    .filter((e) => dimensions.some((d) => getValueCm(e, d) !== undefined))
    .map(toToolEntity)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function relatedEntities(entity: Entity, limit = 6): Entity[] {
  const pool = ENTITIES.filter(
    (e) =>
      e.slug !== entity.slug &&
      e.category === entity.category &&
      e.subcategory === entity.subcategory &&
      e.status === "published",
  );
  const dim = entity.measurements[0]?.dimension;
  const value = dim ? getValueCm(entity, dim) : undefined;
  if (dim && value !== undefined) {
    pool.sort((a, b) => {
      const av = getValueCm(a, dim) ?? Infinity;
      const bv = getValueCm(b, dim) ?? Infinity;
      return Math.abs(av - value) - Math.abs(bv - value);
    });
  }
  return pool.slice(0, limit);
}

export function neighbouringByDimension(
  entity: Entity,
  dimension: Dimension,
  limit = 4,
): Array<{ entity: Entity; value: number; delta: number }> {
  const value = getValueCm(entity, dimension);
  if (value === undefined) return [];
  return ENTITIES.filter((e) => e.slug !== entity.slug)
    .map((e) => ({ entity: e, value: getValueCm(e, dimension) }))
    .filter((row): row is { entity: Entity; value: number } => row.value !== undefined)
    .sort((a, b) => Math.abs(a.value - value) - Math.abs(b.value - value))
    .slice(0, limit)
    .map((row) => ({ ...row, delta: row.value - value }));
}
