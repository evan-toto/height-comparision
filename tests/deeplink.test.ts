import { describe, expect, it } from "vitest";
import { describeMissing, resolveDeepLink } from "@/lib/comparison/deeplink";

const entities = [
  { slug: "tom-cruise", values: { height: 170 } },
  { slug: "shaquille-o-neal", values: { height: 216 } },
  { slug: "giraffe", values: { shoulder_height: 330, body_length: 380 } },
];

describe("resolveDeepLink", () => {
  it("resolves known slugs in the order the link asked for them", () => {
    const { resolved, missing } = resolveDeepLink(
      "shaquille-o-neal,tom-cruise",
      entities,
      "height",
      10,
    );
    expect(resolved.map((item) => item.slug)).toEqual(["shaquille-o-neal", "tom-cruise"]);
    expect(resolved.map((item) => item.valueCm)).toEqual([216, 170]);
    expect(missing).toEqual([]);
  });

  it("reports slugs it cannot serve instead of dropping them", () => {
    const { resolved, missing } = resolveDeepLink(
      "tom-cruise,shaquille-oneal,kevin-hart",
      entities,
      "height",
      10,
    );
    expect(resolved).toHaveLength(1);
    expect(missing).toEqual(["shaquille-oneal", "kevin-hart"]);
  });

  it("treats an entity without the requested dimension as missing", () => {
    const { resolved, missing } = resolveDeepLink("tom-cruise,giraffe", entities, "height", 10);
    expect(resolved.map((item) => item.slug)).toEqual(["tom-cruise"]);
    expect(missing).toEqual(["giraffe"]);
  });

  it("trims whitespace, ignores empty segments, and respects the limit", () => {
    const { resolved } = resolveDeepLink(
      " tom-cruise , ,shaquille-o-neal,unknown-1,unknown-2",
      entities,
      "height",
      2,
    );
    expect(resolved.map((item) => item.slug)).toEqual(["tom-cruise", "shaquille-o-neal"]);
  });

  it("returns everything as missing when nothing matches", () => {
    const { resolved, missing } = resolveDeepLink("nobody-here", entities, "height", 10);
    expect(resolved).toEqual([]);
    expect(missing).toEqual(["nobody-here"]);
  });
});

describe("describeMissing", () => {
  it("quotes each slug so the notice reads as a list of names", () => {
    expect(describeMissing(["a", "b"])).toBe('"a", "b"');
    expect(describeMissing([])).toBe("");
  });
});
