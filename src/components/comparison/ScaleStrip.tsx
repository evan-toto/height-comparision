import type { Category, Dimension } from "@/types/content";
import { Silhouette } from "@/components/silhouette/Silhouette";
import { shapeForDimension } from "@/lib/silhouette/shapes";

export interface StripItem {
  name: string;
  shape: string;
  category: Category;
  valueCm: number;
  color: string;
  dimension?: Dimension;
}

/**
 * A static, server-rendered proportional strip used in hero areas and entity
 * pages. It uses the same span logic as the interactive canvas.
 */
export function ScaleStrip({
  items,
  height = 260,
  width,
  showLabels = true,
}: {
  items: StripItem[];
  height?: number;
  width?: number;
  showLabels?: boolean;
}) {
  const padding = { top: showLabels ? 34 : 12, bottom: showLabels ? 34 : 12, left: 16, right: 16 };
  const usable = height - padding.top - padding.bottom;
  const max = items.reduce((m, i) => Math.max(m, i.valueCm), 1);
  const scale = usable / max;
  const slot = 118;
  const canvasWidth = width ?? Math.max(320, items.length * slot + padding.left + padding.right);
  const slotWidth = (canvasWidth - padding.left - padding.right) / Math.max(1, items.length);
  const baseline = height - padding.bottom;

  return (
    <svg
      viewBox={`0 0 ${canvasWidth} ${height}`}
      width="100%"
      height={height}
      role="img"
      aria-label="Subjects shown to scale"
      style={{ display: "block", overflow: "visible" }}
    >
      <line x1={8} x2={canvasWidth - 8} y1={baseline} y2={baseline} stroke="#cbd5e1" strokeWidth={1.5} />
      {items.map((item, index) => {
        const { aspect, span } = shapeForDimension(
          item.shape,
          item.category,
          item.dimension ?? "height",
        );
        const [from, to] = span;
        const spanLength = Math.max(0.1, to - from);
        const rendered = item.valueCm * scale;
        const totalH = rendered / spanLength;
        const boxW = totalH * aspect;
        const center = padding.left + slotWidth * index + slotWidth / 2;
        const boxBottom = baseline + from * totalH;
        return (
          <g key={`${item.name}-${index}`}>
            <Silhouette
              shape={item.shape}
              category={item.category}
              color={item.color}
              x={center - boxW / 2}
              y={boxBottom - totalH}
              width={boxW}
              height={totalH}
              title={item.name}
            />
            {showLabels ? (
              <text
                x={center}
                y={baseline + 20}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="#334155"
                fontFamily="system-ui, sans-serif"
              >
                {item.name}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
