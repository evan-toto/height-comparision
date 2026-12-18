import type { Dimension, Entity } from "@/types/content";
import { getMeasurement } from "./repository";

/** Returns the published min/max range for a dimension, in centimetres. */
export function measureValue(entity: Entity, dimension: Dimension): [number, number] | null {
  const measurement = getMeasurement(entity, dimension);
  if (!measurement) return null;
  if (measurement.min_value === undefined || measurement.max_value === undefined) return null;
  const factor = measurement.unit === "m" ? 100 : measurement.unit === "mm" ? 0.1 : 1;
  return [measurement.min_value * factor, measurement.max_value * factor];
}
