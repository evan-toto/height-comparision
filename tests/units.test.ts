import { describe, expect, it } from "vitest";
import {
  formatFeetInches,
  formatLength,
  fromCm,
  parseLengthInput,
  roundTo,
  toCm,
} from "@/lib/comparison/units";

describe("unit conversion", () => {
  it("converts every supported unit to centimetres", () => {
    expect(toCm(1, "cm")).toBe(1);
    expect(toCm(1, "m")).toBe(100);
    expect(toCm(1, "mm")).toBe(0.1);
    expect(toCm(1, "in")).toBeCloseTo(2.54, 6);
    expect(toCm(1, "ft")).toBeCloseTo(30.48, 6);
  });

  it("round-trips through centimetres without drift", () => {
    for (const unit of ["cm", "m", "mm", "in", "ft"] as const) {
      const cm = 173.4;
      expect(toCm(fromCm(cm, unit), unit)).toBeCloseTo(cm, 6);
    }
  });

  it("formats feet and inches, carrying 12 inches into the next foot", () => {
    expect(formatFeetInches(177.8)).toBe("5\u2032 10\u2033");
    expect(formatFeetInches(182.88)).toBe("6\u2032 0\u2033");
    expect(formatFeetInches(30.48)).toBe("1\u2032 0\u2033");
  });

  it("formats values with sensible precision per unit", () => {
    expect(formatLength(180, "cm")).toBe("180 cm");
    expect(formatLength(12.5, "cm")).toBe("12.5 cm");
    expect(formatLength(180, "m")).toBe("1.80 m");
    expect(formatLength(90, "m")).toBe("0.90 m");
    expect(formatLength(180, "ft")).toContain("\u2032");
  });

  it("rounds halves consistently", () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(2.344, 1)).toBe(2.3);
  });
});

describe("parseLengthInput", () => {
  it("accepts decimals and thousands separators", () => {
    expect(parseLengthInput("1,800", "cm")).toBe(1800);
    expect(parseLengthInput(" 1.8 ", "m")).toBeCloseTo(180, 6);
    expect(parseLengthInput("5.75", "ft")).toBeCloseTo(175.26, 4);
  });

  it("rejects zero, negatives, NaN and out-of-range values", () => {
    expect(parseLengthInput("0", "cm")).toBeNull();
    expect(parseLengthInput("-170", "cm")).toBeNull();
    expect(parseLengthInput("abc", "cm")).toBeNull();
    expect(parseLengthInput("", "cm")).toBeNull();
    expect(parseLengthInput("999999", "m")).toBeNull();
  });
});
