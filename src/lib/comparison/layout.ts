import type { Dimension } from "@/types/content";
import { DIMENSIONS } from "./dimensions";

export interface LayoutSubject {
  id: string;
  name: string;
  valueCm: number;
  aspect: number;
  verticalSpan: [number, number];
  horizontalSpan: [number, number];
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlacedSubject {
  id: string;
  index: number;
  box: Box;
  /** Y coordinate of the name label. */
  labelY: number;
  labelX: number;
  labelAnchor: "middle" | "start";
  /** Y coordinate of the measured-value label. */
  valueY: number;
  valueX: number;
  valueAnchor: "middle" | "start";
  /** Rendered length of the measured span, in canvas units. */
  renderedValue: number;
  /** Column/row bounds, used to draw the difference guides. */
  slotStart: number;
  slotSize: number;
}

export interface RulerTick {
  valueCm: number;
  y?: number;
  x?: number;
  label: string;
}

export interface ComparisonLayout {
  mode: "vertical" | "horizontal";
  width: number;
  height: number;
  baselineY: number;
  placements: PlacedSubject[];
  ticks: RulerTick[];
  maxValueCm: number;
  scale: number;
}

export interface LayoutOptions {
  width: number;
  height: number;
  showRuler?: boolean;
  padding?: { top: number; bottom: number; left: number; right: number };
}

const DEFAULT_PADDING = { top: 56, bottom: 52, left: 24, right: 24 };

const NICE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000];

/** Upper bound on a single row so a tall animal cannot blow up the canvas. */
const MAX_ROW_HEIGHT = 300;

export function niceStep(maxValue: number, targetTicks = 5): number {
  const rough = maxValue / Math.max(1, targetTicks);
  for (const step of NICE_STEPS) {
    if (step >= rough) return step;
  }
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  return Math.ceil(rough / magnitude) * magnitude;
}

export function buildTicks(maxValue: number, targetTicks = 5): number[] {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return [];
  const step = niceStep(maxValue, targetTicks);
  const ticks: number[] = [];
  for (let v = step; v <= maxValue * 1.0001; v += step) ticks.push(v);
  return ticks;
}

function sanitize(subjects: LayoutSubject[]): LayoutSubject[] {
  return subjects.filter(
    (s) => Number.isFinite(s.valueCm) && s.valueCm > 0,
  );
}

/**
 * Vertical layout: subjects stand on a shared baseline, widths are derived from
 * the silhouette aspect ratio so proportions stay truthful.
 */
export function layoutVertical(
  subjects: LayoutSubject[],
  options: LayoutOptions,
): ComparisonLayout {
  const padding = { ...DEFAULT_PADDING, ...(options.padding ?? {}) };
  const valid = sanitize(subjects);
  const width = options.width;
  const height = options.height;
  const baselineY = height - padding.bottom;
  const usableHeight = Math.max(60, baselineY - padding.top);
  const usableWidth = Math.max(120, width - padding.left - padding.right);
  const maxValueCm = valid.reduce((m, s) => Math.max(m, s.valueCm), 1);

  let scale = usableHeight / maxValueCm;
  const slotSize = usableWidth / Math.max(1, valid.length);

  for (const subject of valid) {
    const span = Math.max(0.05, subject.verticalSpan[1] - subject.verticalSpan[0]);
    const totalHeight = (subject.valueCm * scale) / span;
    const boxWidth = totalHeight * subject.aspect;
    const limit = slotSize * 0.86;
    if (boxWidth > limit) {
      scale = Math.min(scale, (limit / boxWidth) * scale);
    }
  }

  const placements: PlacedSubject[] = valid.map((subject, index) => {
    const span: [number, number] = [
      Math.max(0, Math.min(1, subject.verticalSpan[0])),
      Math.max(0, Math.min(1, subject.verticalSpan[1])),
    ];
    const spanLength = Math.max(0.05, span[1] - span[0]);
    const renderedValue = subject.valueCm * scale;
    const totalHeight = renderedValue / spanLength;
    const boxWidth = totalHeight * subject.aspect;
    const slotStart = padding.left + slotSize * index;
    const centerX = slotStart + slotSize / 2;
    const drawingBottom = baselineY + span[0] * totalHeight;
    return {
      id: subject.id,
      index,
      box: {
        x: centerX - boxWidth / 2,
        y: drawingBottom - totalHeight,
        w: boxWidth,
        h: totalHeight,
      },
      labelX: centerX,
      labelY: baselineY + 22,
      labelAnchor: "middle",
      valueX: centerX,
      valueY: baselineY - renderedValue - 10,
      valueAnchor: "middle",
      renderedValue,
      slotStart,
      slotSize,
    };
  });

  const ticks: RulerTick[] = options.showRuler
    ? buildTicks(maxValueCm).map((value) => ({
        valueCm: value,
        y: baselineY - value * scale,
        label: `${value}`,
      }))
    : [];

  return {
    mode: "vertical",
    width,
    height,
    baselineY,
    placements,
    ticks,
    maxValueCm,
    scale,
  };
}

/**
 * Horizontal layout: subjects share a left origin and are stacked in rows.
 *
 * Length comparisons are scaled by width only. A tall animal drawn at its real
 * body length is genuinely taller on the page, so each row is sized from the
 * artwork instead of squeezing the drawing into a fixed row height.
 */
export function layoutHorizontal(
  subjects: LayoutSubject[],
  options: LayoutOptions,
): ComparisonLayout {
  const padding = {
    ...DEFAULT_PADDING,
    ...(options.padding ?? {}),
    left: 132,
  };
  const valid = sanitize(subjects);
  const width = options.width;
  const usableWidth = Math.max(120, width - padding.left - padding.right);
  const maxValueCm = valid.reduce((m, s) => Math.max(m, s.valueCm), 1);

  const spans = valid.map((subject) => {
    const span: [number, number] = [
      Math.max(0, Math.min(1, subject.horizontalSpan[0])),
      Math.max(0, Math.min(1, subject.horizontalSpan[1])),
    ];
    return { span, spanLength: Math.max(0.05, span[1] - span[0]) };
  });

  // Fill the available width, then pull back if a tall animal (a giraffe drawn
  // at full body length is several metres high) would make the row unreadable.
  let scale = usableWidth / maxValueCm;
  for (let i = 0; i < valid.length; i += 1) {
    const { spanLength } = spans[i];
    const aspect = Math.max(0.05, valid[i].aspect);
    const boxHeight = (valid[i].valueCm * scale) / spanLength / aspect;
    if (boxHeight > MAX_ROW_HEIGHT) {
      scale = Math.min(scale, (MAX_ROW_HEIGHT * aspect * spanLength) / valid[i].valueCm);
    }
  }

  const rows = valid.map((subject, i) => {
    const { span, spanLength } = spans[i];
    const renderedValue = subject.valueCm * scale;
    const totalWidth = renderedValue / spanLength;
    const boxHeight = totalWidth / Math.max(0.05, subject.aspect);
    return { subject, span, renderedValue, totalWidth, boxHeight };
  });

  const GAP = 16;
  const MIN_ROW = 62;
  let cursorY = padding.top;

  const placements: PlacedSubject[] = rows.map((row, index) => {
    const rowHeight = Math.max(MIN_ROW, row.boxHeight);
    const rowTop = cursorY;
    const rowCenter = rowTop + rowHeight / 2;
    const drawingLeft = padding.left - row.span[0] * row.totalWidth;
    cursorY += rowHeight + GAP;
    return {
      id: row.subject.id,
      index,
      box: {
        x: drawingLeft,
        y: rowCenter - row.boxHeight / 2,
        w: row.totalWidth,
        h: row.boxHeight,
      },
      labelX: 8,
      labelY: rowTop + 16,
      labelAnchor: "start",
      valueX: 8,
      valueY: rowTop + 35,
      valueAnchor: "start",
      renderedValue: row.renderedValue,
      slotStart: rowTop,
      slotSize: rowHeight,
    };
  });

  const height = rows.length ? cursorY - GAP + padding.bottom : options.height;

  const ticks: RulerTick[] = options.showRuler
    ? buildTicks(maxValueCm).map((value) => ({
        valueCm: value,
        x: padding.left + value * scale,
        label: `${value}`,
      }))
    : [];

  return {
    mode: "horizontal",
    width,
    height,
    baselineY: height - padding.bottom,
    placements,
    ticks,
    maxValueCm,
    scale,
  };
}

export function layoutComparison(
  subjects: LayoutSubject[],
  dimension: Dimension,
  options: LayoutOptions,
): ComparisonLayout {
  return DIMENSIONS[dimension].orientation === "horizontal"
    ? layoutHorizontal(subjects, options)
    : layoutVertical(subjects, options);
}
