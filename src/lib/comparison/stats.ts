import type { Dimension } from "@/types/content";
import { isCompatible } from "./dimensions";

export interface StatsSubject {
  id: string;
  name: string;
  valueCm: number;
  dimension: Dimension;
}

export interface StatsRow {
  id: string;
  name: string;
  valueCm: number;
  /** Positive values mean taller/longer than the reference subject. */
  deltaFromTallest: number;
  ratioToTallest: number;
  percentOfTallest: number;
}

export interface ComparisonStats {
  rows: StatsRow[];
  tallestId: string;
  tallestName: string;
  smallestId: string;
  spreadCm: number;
  spreadPercent: number;
  compatible: boolean;
  reason?: string;
}

export function buildComparisonStats(subjects: StatsSubject[]): ComparisonStats {
  const valid = subjects.filter((s) => Number.isFinite(s.valueCm) && s.valueCm > 0);
  const dimensions = new Set(valid.map((s) => s.dimension));
  const compatible = dimensions.size <= 1;

  if (valid.length < 2) {
    const only = valid[0];
    return {
      rows: only
        ? [
            {
              id: only.id,
              name: only.name,
              valueCm: only.valueCm,
              deltaFromTallest: 0,
              ratioToTallest: 1,
              percentOfTallest: 100,
            },
          ]
        : [],
      tallestId: only?.id ?? "",
      tallestName: only?.name ?? "",
      smallestId: only?.id ?? "",
      spreadCm: 0,
      spreadPercent: 0,
      compatible,
      reason: valid.length === 1 ? "Add a second subject to see the difference." : undefined,
    };
  }

  if (!compatible) {
    return {
      rows: valid.map((s) => ({
        id: s.id,
        name: s.name,
        valueCm: s.valueCm,
        deltaFromTallest: 0,
        ratioToTallest: 1,
        percentOfTallest: 100,
      })),
      tallestId: "",
      tallestName: "",
      smallestId: "",
      spreadCm: 0,
      spreadPercent: 0,
      compatible: false,
      reason:
        "These subjects use different measurement dimensions, so they are not plotted against each other.",
    };
  }

  const tallest = valid.reduce((a, b) => (b.valueCm > a.valueCm ? b : a));
  const smallest = valid.reduce((a, b) => (b.valueCm < a.valueCm ? b : a));
  const spreadCm = tallest.valueCm - smallest.valueCm;

  return {
    rows: valid.map((s) => ({
      id: s.id,
      name: s.name,
      valueCm: s.valueCm,
      deltaFromTallest: s.valueCm - tallest.valueCm,
      ratioToTallest: s.valueCm / tallest.valueCm,
      percentOfTallest: (s.valueCm / tallest.valueCm) * 100,
    })),
    tallestId: tallest.id,
    tallestName: tallest.name,
    smallestId: smallest.id,
    spreadCm,
    spreadPercent: (spreadCm / tallest.valueCm) * 100,
    compatible: true,
  };
}

export function assertSameDimension(a: Dimension, b: Dimension): boolean {
  return isCompatible(a, b);
}
