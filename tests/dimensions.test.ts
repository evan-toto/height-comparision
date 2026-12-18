import { describe, expect, it } from "vitest";
import { DIMENSIONS, isCompatible, isLengthDimension } from "@/lib/comparison/dimensions";
import { shapeForDimension, SHAPES } from "@/lib/silhouette/shapes";
import { buildComparisonStats } from "@/lib/comparison/stats";

describe("dimension compatibility", () => {
  it("only allows identical dimensions", () => {
    expect(isCompatible("height", "height")).toBe(true);
    expect(isCompatible("shoulder_height", "shoulder_height")).toBe(true);
  });

  it("refuses to mix different measurement definitions", () => {
    expect(isCompatible("height", "shoulder_height")).toBe(false);
    expect(isCompatible("body_length", "total_length")).toBe(false);
    expect(isCompatible("wingspan", "body_length")).toBe(false);
  });

  it("treats weight as non-comparable on a length canvas", () => {
    expect(isLengthDimension("weight")).toBe(false);
    expect(isCompatible("weight", "weight")).toBe(false);
  });
});

describe("silhouette spans", () => {
  it("keeps every declared span inside the content box", () => {
    for (const shape of Object.values(SHAPES)) {
      for (const dimension of Object.keys(shape.vertical) as Array<keyof typeof shape.vertical>) {
        const { span } = shapeForDimension(shape.key, shape.category, dimension);
        expect(span[0]).toBeGreaterThanOrEqual(0);
        expect(span[1]).toBeLessThanOrEqual(1);
        expect(span[1] - span[0]).toBeGreaterThan(0.05);
      }
      for (const dimension of Object.keys(shape.horizontal) as Array<keyof typeof shape.horizontal>) {
        const { span } = shapeForDimension(shape.key, shape.category, dimension);
        expect(span[0]).toBeGreaterThanOrEqual(0);
        expect(span[1]).toBeLessThanOrEqual(1);
        expect(span[1] - span[0]).toBeGreaterThan(0.05);
      }
    }
  });

  it("uses a horizontal layout for length dimensions", () => {
    expect(shapeForDimension("whale-side", "animal", "body_length").orientation).toBe("horizontal");
    expect(shapeForDimension("giraffe-side", "animal", "shoulder_height").orientation).toBe("vertical");
  });

  it("scales a giraffe shoulder height to the shoulder line, not the head", () => {
    const { span } = shapeForDimension("giraffe-side", "animal", "shoulder_height");
    expect(span[1] - span[0]).toBeLessThan(0.75);
  });
});

describe("comparison stats", () => {
  const rows = [
    { id: "a", name: "A", valueCm: 200, dimension: "height" as const },
    { id: "b", name: "B", valueCm: 150, dimension: "height" as const },
  ];

  it("computes the gap against the tallest subject", () => {
    const stats = buildComparisonStats(rows);
    expect(stats.tallestId).toBe("a");
    expect(stats.spreadCm).toBe(50);
    expect(stats.rows[1].deltaFromTallest).toBe(-50);
    expect(stats.rows[1].percentOfTallest).toBeCloseTo(75, 5);
  });

  it("refuses to compute a difference across dimensions", () => {
    const stats = buildComparisonStats([
      rows[0],
      { id: "c", name: "C", valueCm: 150, dimension: "shoulder_height" as const },
    ]);
    expect(stats.compatible).toBe(false);
    expect(stats.spreadCm).toBe(0);
  });

  it("asks for a second subject rather than dividing by zero", () => {
    const stats = buildComparisonStats([rows[0]]);
    expect(stats.rows).toHaveLength(1);
    expect(stats.reason).toMatch(/second subject/i);
  });
});
