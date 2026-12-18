import type { Dimension } from "@/types/content";

export type Orientation = "vertical" | "horizontal" | "scalar";

export interface DimensionMeta {
  label: string;
  shortLabel: string;
  orientation: Orientation;
  definition: string;
  caveat: string;
  unitHint: string;
}

export const DIMENSIONS: Record<Dimension, DimensionMeta> = {
  height: {
    label: "Height (standing)",
    shortLabel: "Height",
    orientation: "vertical",
    definition:
      "Vertical distance from the ground to the very top of the head, measured on a standing subject without shoes.",
    caveat:
      "Reported heights for public figures are frequently self-reported and can differ from a measured height by several centimetres.",
    unitHint: "top of head to floor",
  },
  shoulder_height: {
    label: "Shoulder height",
    shortLabel: "Shoulder height",
    orientation: "vertical",
    definition:
      "Vertical distance from the ground to the highest point of the shoulder blades (the withers) on a standing animal.",
    caveat:
      "Shoulder height is not the same as overall height: head and neck can add a large amount on species such as giraffes and elephants.",
    unitHint: "withers to floor",
  },
  body_length: {
    label: "Body length",
    shortLabel: "Body length",
    orientation: "horizontal",
    definition:
      "Straight-line distance from the tip of the snout to the base of the tail, measured along the body axis.",
    caveat:
      "Body length excludes the tail. Sources that report nose-to-tail-tip length are recorded under total length instead.",
    unitHint: "snout to tail base",
  },
  total_length: {
    label: "Total length",
    shortLabel: "Total length",
    orientation: "horizontal",
    definition:
      "Distance from the tip of the snout to the tip of the tail, measured along the body axis.",
    caveat:
      "Total length includes the tail, so it is not directly comparable with body length. Long-tailed species change rank depending on which measure is used.",
    unitHint: "snout to tail tip",
  },
  wingspan: {
    label: "Wingspan",
    shortLabel: "Wingspan",
    orientation: "horizontal",
    definition:
      "Distance from wingtip to wingtip with the wings fully extended, measured across the back.",
    caveat:
      "Wingspan is measured on live birds with wings spread flat; museum specimens can measure several percent larger.",
    unitHint: "wingtip to wingtip",
  },
  weight: {
    label: "Body weight",
    shortLabel: "Weight",
    orientation: "scalar",
    definition: "Total body mass of an adult individual, recorded in kilograms.",
    caveat:
      "Weight varies with season, sex and condition by a much larger margin than skeleton-based length measures.",
    unitHint: "adult body mass",
  },
};

export const LENGTH_DIMENSIONS: Dimension[] = [
  "height",
  "shoulder_height",
  "body_length",
  "total_length",
  "wingspan",
];

/** Dimensions offered inside the animal comparison tool. */
export const ANIMAL_TOOL_DIMENSIONS: Dimension[] = [
  "shoulder_height",
  "body_length",
  "total_length",
  "wingspan",
];

export function isLengthDimension(dimension: Dimension): boolean {
  return dimension !== "weight";
}

export function dimensionOrientation(dimension: Dimension): Orientation {
  return DIMENSIONS[dimension].orientation;
}

/**
 * Two measurements may only be placed on the same canvas when they share the
 * exact same dimension. "Height" and "shoulder height" are both vertical but do
 * not describe the same reference line, so they stay separate.
 */
export function isCompatible(a: Dimension, b: Dimension): boolean {
  return a === b && isLengthDimension(a);
}
