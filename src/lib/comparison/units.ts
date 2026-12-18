import type { LengthUnit } from "@/types/content";

export const LENGTH_UNITS: LengthUnit[] = ["cm", "m", "ft", "in", "mm"];

export const UNIT_TO_CM: Record<LengthUnit, number> = {
  mm: 0.1,
  cm: 1,
  m: 100,
  in: 2.54,
  ft: 30.48,
};

export const UNIT_LABEL: Record<LengthUnit, string> = {
  mm: "millimetres (mm)",
  cm: "centimetres (cm)",
  m: "metres (m)",
  in: "inches (in)",
  ft: "feet (ft)",
};

export function toCm(value: number, unit: LengthUnit): number {
  return value * UNIT_TO_CM[unit];
}

export function fromCm(cm: number, unit: LengthUnit): number {
  return cm / UNIT_TO_CM[unit];
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  // Nudge past binary floating point error so 1.005 -> 1.01, not 1.00.
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** 178 -> "5' 10\"" */
export function formatFeetInches(cm: number): string {
  const totalInches = cm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return `${feet}\u2032 ${inches}\u2033`;
}

export function formatLength(cm: number, unit: LengthUnit): string {
  if (unit === "ft") return formatFeetInches(cm);
  const value = fromCm(cm, unit);
  if (unit === "m") return `${value.toFixed(value < 10 ? 2 : 1)} m`;
  if (unit === "mm") return `${value.toFixed(0)} mm`;
  // Drop a trailing ".0" so a 16 cm gap reads "16 cm", not "16.0 cm".
  const trim = (n: number, decimals: number) => {
    const rounded = Number(n.toFixed(decimals));
    return Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(decimals);
  };
  if (unit === "in") return `${trim(value, value < 24 ? 1 : 0)} in`;
  return `${trim(value, value < 20 ? 1 : 0)} cm`;
}

/** Primary unit plus a secondary reference for context. */
export function formatLengthWithAlternate(cm: number, unit: LengthUnit): string {
  if (unit === "ft" || unit === "in") {
    return `${formatLength(cm, unit)} (${formatLength(cm, "cm")})`;
  }
  return `${formatLength(cm, unit)} (${formatFeetInches(cm)})`;
}

export function formatWeight(kg: number): string {
  if (kg >= 1000) {
    return `${roundTo(kg / 1000, kg >= 10000 ? 0 : 1)} t`;
  }
  return `${roundTo(kg, kg < 10 ? 1 : 0)} kg`;
}

/** Parse a user supplied length. Returns null when it is not a usable number. */
export function parseLengthInput(raw: string, unit: LengthUnit): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  const cm = toCm(value, unit);
  if (cm < 1 || cm > 100000) return null;
  return cm;
}
