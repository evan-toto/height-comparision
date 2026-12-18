import { describe, expect, it } from "vitest";
import {
  MAX_SUBJECTS,
  decodeShareState,
  encodeShareState,
  stateFromSubjects,
} from "@/lib/comparison/share";
import type { Subject } from "@/types/content";

const make = (i: number): Subject => ({
  id: `s${i}`,
  name: `Subject ${i}`,
  valueCm: 170 + i,
  shape: "human-male-front",
  category: "person",
  color: "#1d4ed8",
  entitySlug: `entity-${i}`,
  isCustom: false,
});

describe("share codec", () => {
  it("round-trips a full comparison", () => {
    const subjects = Array.from({ length: 4 }, (_, i) => make(i));
    const encoded = encodeShareState(stateFromSubjects("people", "height", "cm", subjects));
    const decoded = decodeShareState(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.s).toHaveLength(4);
    expect(decoded?.s[0].n).toBe("Subject 0");
    expect(decoded?.s[0].v).toBe(170);
    expect(decoded?.s[0].s).toBe("entity-0");
    expect(decoded?.d).toBe("height");
    expect(decoded?.u).toBe("cm");
  });

  it("produces URL-safe output", () => {
    const encoded = encodeShareState(stateFromSubjects("people", "height", "cm", [make(1)]));
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("rejects corrupted, empty and oversized payloads", () => {
    expect(decodeShareState(null)).toBeNull();
    expect(decodeShareState("")).toBeNull();
    expect(decodeShareState("!!!!not-base64!!!!")).toBeNull();
    expect(decodeShareState("x".repeat(5000))).toBeNull();
  });

  it("rejects an unknown schema version", () => {
    const encoded = encodeShareState({
      v: 99,
      t: "people",
      d: "height",
      u: "cm",
      s: [{ k: "human-male-front", n: "A", v: 180 }],
    });
    expect(decodeShareState(encoded)).toBeNull();
  });

  it("caps the number of subjects", () => {
    const subjects = Array.from({ length: MAX_SUBJECTS + 4 }, (_, i) => make(i));
    const decoded = decodeShareState(
      encodeShareState(stateFromSubjects("people", "height", "cm", subjects)),
    );
    expect(decoded?.s).toHaveLength(MAX_SUBJECTS);
  });

  it("clamps absurd values instead of trusting them", () => {
    const encoded = encodeShareState({
      v: 1,
      t: "animals",
      d: "shoulder_height",
      u: "m",
      s: [{ k: "giraffe-side", n: "Giraffe", v: 1e9 }],
    });
    const decoded = decodeShareState(encoded);
    expect(decoded?.s[0].v).toBeLessThanOrEqual(100000);
  });
});
