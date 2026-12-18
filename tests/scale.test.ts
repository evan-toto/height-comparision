import { describe, expect, it } from "vitest";
import { buildTicks, layoutHorizontal, layoutVertical, niceStep } from "@/lib/comparison/layout";

const subject = (id: string, valueCm: number, aspect = 0.4) => ({
  id,
  name: id,
  valueCm,
  aspect,
  verticalSpan: [0, 1] as [number, number],
  horizontalSpan: [0, 1] as [number, number],
});

const opts = { width: 1000, height: 600, showRuler: false };

describe("vertical layout", () => {
  it("keeps heights strictly proportional to the values", () => {
    const layout = layoutVertical([subject("a", 180), subject("b", 90)], opts);
    const [a, b] = layout.placements;
    expect(a.renderedValue / b.renderedValue).toBeCloseTo(2, 5);
    expect(a.box.h / b.box.h).toBeCloseTo(2, 5);
  });

  it("stands every subject on the same baseline", () => {
    const layout = layoutVertical(
      [subject("a", 200), subject("b", 150), subject("c", 100)],
      opts,
    );
    for (const placement of layout.placements) {
      expect(placement.box.y + placement.box.h).toBeCloseTo(layout.baselineY, 4);
    }
  });

  it("fits the tallest subject inside the canvas", () => {
    const layout = layoutVertical([subject("a", 2400), subject("b", 175)], opts);
    const tallest = layout.placements[0];
    expect(tallest.box.y).toBeGreaterThanOrEqual(0);
    expect(tallest.box.y + tallest.box.h).toBeLessThanOrEqual(600);
  });

  it("handles ten subjects without overlapping columns", () => {
    const many = Array.from({ length: 10 }, (_, i) => subject(`s${i}`, 160 + i * 4));
    const layout = layoutVertical(many, opts);
    const centres = layout.placements.map((p) => p.box.x + p.box.w / 2);
    expect(new Set(centres.map((c) => Math.round(c))).size).toBe(10);
  });

  it("ignores non-positive values instead of producing NaN", () => {
    const layout = layoutVertical([subject("a", 180), subject("bad", 0)], opts);
    expect(layout.placements).toHaveLength(1);
    expect(Number.isFinite(layout.scale)).toBe(true);
  });

  it("scales the measured span, not the whole drawing", () => {
    const shoulder = {
      ...subject("g", 300, 0.62),
      verticalSpan: [0, 0.6] as [number, number],
    };
    const layout = layoutVertical([shoulder], opts);
    const placement = layout.placements[0];
    // 300 cm of shoulder height renders as 300 * scale...
    expect(placement.renderedValue).toBeCloseTo(300 * layout.scale, 5);
    // ...and the neck above the shoulder line makes the drawing taller than that.
    expect(placement.box.h).toBeCloseTo(placement.renderedValue / 0.6, 4);
    // Shoulder height is measured from the ground, so the drawing sits on the baseline.
    expect(placement.box.y + placement.box.h).toBeCloseTo(layout.baselineY, 4);
  });

  it("floats a subject with a raised measurement line above the baseline", () => {
    const chest = {
      ...subject("c", 100, 0.5),
      verticalSpan: [0.2, 0.8] as [number, number],
    };
    const layout = layoutVertical([chest], opts);
    const placement = layout.placements[0];
    expect(placement.box.y + placement.box.h).toBeGreaterThan(layout.baselineY);
    expect(placement.renderedValue).toBeCloseTo(100 * layout.scale, 5);
  });
});

describe("horizontal layout", () => {
  it("keeps lengths proportional and starts every row at the same origin", () => {
    const layout = layoutHorizontal(
      [subject("whale", 2400, 6), subject("elephant", 600, 1.5)],
      { ...opts, showRuler: true },
    );
    const [whale, elephant] = layout.placements;
    expect(whale.renderedValue / elephant.renderedValue).toBeCloseTo(4, 5);
    expect(whale.box.x).toBeCloseTo(elephant.box.x, 5);
  });

  it("grows the canvas instead of squeezing a tall subject", () => {
    const layout = layoutHorizontal(
      [subject("giraffe", 380, 0.62), subject("elephant", 600, 1.5)],
      opts,
    );
    expect(layout.height).toBeGreaterThan(opts.height);
    expect(layout.placements[0].box.h).toBeLessThanOrEqual(301);
  });
});

describe("ruler", () => {
  it("picks human-friendly steps", () => {
    expect(niceStep(2400)).toBe(500);
    expect(niceStep(180)).toBe(50);
    expect(niceStep(9)).toBe(2);
  });

  it("never emits a tick beyond the largest value", () => {
    const ticks = buildTicks(320);
    expect(ticks.at(-1)).toBeLessThanOrEqual(320);
    expect(ticks.every((t) => t > 0)).toBe(true);
  });
});
