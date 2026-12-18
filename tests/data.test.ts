import { describe, expect, it } from "vitest";
import { COMPARISONS, ENTITIES, getValueCm } from "@/lib/data/repository";
import { SHAPES } from "@/lib/silhouette/shapes";
import type { Dimension } from "@/types/content";

const LENGTH_UNITS = ["mm", "cm", "m", "in", "ft"];

describe("entity data", () => {
  it("has unique ids and slugs", () => {
    expect(new Set(ENTITIES.map((e) => e.id)).size).toBe(ENTITIES.length);
    expect(new Set(ENTITIES.map((e) => e.slug)).size).toBe(ENTITIES.length);
  });

  it("uses URL-safe slugs", () => {
    for (const entity of ENTITIES) {
      expect(entity.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("has at least one measurement per entity", () => {
    for (const entity of ENTITIES) {
      expect(entity.measurements.length).toBeGreaterThan(0);
    }
  });

  it("uses positive values with min <= value <= max", () => {
    for (const entity of ENTITIES) {
      for (const m of entity.measurements) {
        expect(m.value).toBeGreaterThan(0);
        if (m.unit !== "kg") expect(LENGTH_UNITS).toContain(m.unit);
        if (m.min_value !== undefined && m.max_value !== undefined) {
          expect(m.min_value).toBeLessThanOrEqual(m.max_value);
          expect(m.value).toBeGreaterThanOrEqual(m.min_value);
          expect(m.value).toBeLessThanOrEqual(m.max_value);
        }
      }
    }
  });

  it("does not repeat the same dimension twice on one entity", () => {
    for (const entity of ENTITIES) {
      const dims = entity.measurements.map((m) => m.dimension);
      expect(new Set(dims).size).toBe(dims.length);
    }
  });

  it("gives every public entity a source with an access date", () => {
    for (const entity of ENTITIES) {
      expect(entity.sources.length).toBeGreaterThan(0);
      for (const source of entity.sources) {
        expect(source.url).toMatch(/^https:\/\//);
        expect(source.accessed_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(source.name.length).toBeGreaterThan(3);
      }
    }
  });

  it("points every entity at a silhouette that exists", () => {
    for (const entity of ENTITIES) {
      expect(SHAPES[entity.silhouette], `${entity.slug} -> ${entity.silhouette}`).toBeDefined();
    }
  });

  it("only marks an entity indexable when it has unique content", () => {
    for (const entity of ENTITIES) {
      if (entity.seo.indexable) {
        expect(entity.seo.title.length).toBeGreaterThan(10);
        expect(entity.seo.description.length).toBeGreaterThan(40);
        expect(entity.content.summary.length).toBeGreaterThan(40);
        expect(entity.status).toBe("published");
      }
    }
  });

  it("gives every measurement a definition on the entity", () => {
    for (const entity of ENTITIES) {
      expect(entity.content.measurement_method.length).toBeGreaterThan(30);
    }
  });
});

describe("comparison presets", () => {
  it("references entities that exist and share one dimension", () => {
    for (const preset of COMPARISONS) {
      expect(preset.subjects.length).toBeGreaterThanOrEqual(2);
      for (const slug of preset.subjects) {
        const entity = ENTITIES.find((e) => e.slug === slug);
        expect(entity, `${preset.slug} -> ${slug}`).toBeDefined();
        const value = getValueCm(entity!, preset.dimension as Dimension);
        expect(value, `${preset.slug} -> ${slug} (${preset.dimension})`).toBeDefined();
        expect(value!).toBeGreaterThan(0);
      }
    }
  });

  it("has unique slugs and non-empty copy", () => {
    expect(new Set(COMPARISONS.map((c) => c.slug)).size).toBe(COMPARISONS.length);
    for (const preset of COMPARISONS) {
      expect(preset.intro.length).toBeGreaterThan(40);
      expect(preset.takeaway.length).toBeGreaterThan(30);
    }
  });
});
