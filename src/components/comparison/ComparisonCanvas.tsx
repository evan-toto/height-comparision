import type { Ref } from "react";
import type { Category, Dimension, LengthUnit, Subject } from "@/types/content";
import type { ComparisonLayout } from "@/lib/comparison/layout";
import { DIMENSIONS } from "@/lib/comparison/dimensions";
import { formatLength } from "@/lib/comparison/units";
import { Silhouette } from "@/components/silhouette/Silhouette";

export interface ComparisonCanvasProps {
  layout: ComparisonLayout;
  subjects: Subject[];
  dimension: Dimension;
  unit: LengthUnit;
  showRuler: boolean;
  showValues: boolean;
  svgRef?: Ref<SVGSVGElement>;
}

const INK = "#0b1220";
const MUTED = "#64748b";
const LINE = "#dbe2ea";

export function ComparisonCanvas({
  layout,
  subjects,
  dimension,
  unit,
  showRuler,
  showValues,
  svgRef,
}: ComparisonCanvasProps) {
  const byId = new Map(subjects.map((s) => [s.id, s]));
  const { width, height, mode, placements, ticks, baselineY } = layout;
  const tallestCm = subjects.reduce((m, s) => Math.max(m, s.valueCm), 0);
  const tallest = placements.reduce(
    (best, p) => (p.renderedValue > (best?.renderedValue ?? 0) ? p : best),
    placements[0],
  );
  const meta = DIMENSIONS[dimension];

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${meta.label} comparison to scale, ${placements.length} subjects`}
      style={{ display: "block", maxWidth: "none" }}
      fontFamily='system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    >
      <title>{`${meta.label} comparison`}</title>
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />

      {showRuler
        ? ticks.map((tick) => {
            if (mode === "vertical" && tick.y !== undefined) {
              return (
                <g key={`tick-${tick.valueCm}`}>
                  <line
                    x1={46}
                    x2={width - 8}
                    y1={tick.y}
                    y2={tick.y}
                    stroke={LINE}
                    strokeWidth={1}
                    strokeDasharray="4 5"
                  />
                  <text
                    x={40}
                    y={tick.y + 4}
                    textAnchor="end"
                    fontSize={11}
                    fill={MUTED}
                  >
                    {formatLength(tick.valueCm, unit)}
                  </text>
                </g>
              );
            }
            if (mode === "horizontal" && tick.x !== undefined) {
              return (
                <g key={`tick-${tick.valueCm}`}>
                  <line
                    x1={tick.x}
                    x2={tick.x}
                    y1={54}
                    y2={height - 34}
                    stroke={LINE}
                    strokeWidth={1}
                    strokeDasharray="4 5"
                  />
                  <text
                    x={tick.x}
                    y={height - 16}
                    textAnchor="middle"
                    fontSize={11}
                    fill={MUTED}
                  >
                    {formatLength(tick.valueCm, unit)}
                  </text>
                </g>
              );
            }
            return null;
          })
        : null}

      {mode === "vertical" ? (
        <line
          x1={12}
          x2={width - 12}
          y1={baselineY}
          y2={baselineY}
          stroke="#94a3b8"
          strokeWidth={1.5}
        />
      ) : null}

      {placements.map((placement) => {
        const subject = byId.get(placement.id);
        if (!subject) return null;
        const delta = subject.valueCm - tallestCm;
        return (
          <g key={placement.id}>
            <Silhouette
              shape={subject.shape}
              category={(subject.category ?? "person") as Category}
              color={subject.color}
              x={placement.box.x}
              y={placement.box.y}
              width={placement.box.w}
              height={placement.box.h}
              title={subject.name}
            />
            <text
              x={placement.labelX}
              y={placement.labelY}
              textAnchor={placement.labelAnchor}
              fontSize={13}
              fontWeight={600}
              fill={INK}
            >
              {subject.name.length > 22 ? `${subject.name.slice(0, 21)}…` : subject.name}
            </text>
            {showValues ? (
              <text
                x={placement.valueX}
                y={placement.valueY}
                textAnchor={placement.valueAnchor}
                fontSize={12}
                fontWeight={600}
                fill={subject.color}
              >
                {formatLength(subject.valueCm, unit)}
              </text>
            ) : null}
            {delta !== 0 && mode === "vertical" ? (
              <text
                x={placement.labelX}
                y={placement.labelY + 15}
                textAnchor={placement.labelAnchor}
                fontSize={11}
                fill={MUTED}
              >
                {delta < 0
                  ? `${formatLength(Math.abs(delta), unit)} shorter`
                  : `${formatLength(delta, unit)} taller`}
              </text>
            ) : null}
            {delta !== 0 && mode === "horizontal" ? (
              <text
                x={placement.labelX}
                y={placement.valueY + 17}
                textAnchor={placement.labelAnchor}
                fontSize={11}
                fill={MUTED}
              >
                {delta < 0
                  ? `${formatLength(Math.abs(delta), unit)} shorter`
                  : `${formatLength(delta, unit)} longer`}
              </text>
            ) : null}
          </g>
        );
      })}

      {mode === "vertical" && tallest ? (
        <g>
          <line
            x1={46}
            x2={width - 8}
            y1={tallest.valueY + 4}
            y2={tallest.valueY + 4}
            stroke="#cbd5e1"
            strokeWidth={1}
            strokeDasharray="2 6"
          />
        </g>
      ) : null}
    </svg>
  );
}
