import type { Category } from "@/types/content";
import { getShape, type Prim } from "@/lib/silhouette/shapes";

function renderPrim(prim: Prim, index: number) {
  if (prim.k === "e") {
    const transform = prim.rot ? `rotate(${prim.rot} ${prim.cx} ${prim.cy})` : undefined;
    return (
      <ellipse
        key={index}
        cx={prim.cx}
        cy={prim.cy}
        rx={prim.rx}
        ry={prim.ry}
        transform={transform}
      />
    );
  }
  if (prim.k === "r") {
    return (
      <rect
        key={index}
        x={prim.x}
        y={prim.y}
        width={prim.w}
        height={prim.h}
        rx={prim.rx ?? 0}
      />
    );
  }
  if (prim.k === "s") {
    return (
      <path
        key={index}
        d={prim.d}
        fill="none"
        stroke="currentColor"
        strokeWidth={prim.w}
        strokeLinecap="round"
      />
    );
  }
  return <path key={index} d={prim.d} />;
}

export interface SilhouetteProps {
  shape: string;
  category: Category;
  color?: string;
  x?: number | string;
  y?: number | string;
  width: number;
  height: number;
  title?: string;
  className?: string;
  preserveAspectRatio?: string;
}

/**
 * A silhouette is rendered as a nested SVG so that it can be placed at an exact
 * box inside the comparison canvas while keeping its own coordinate system.
 */
export function Silhouette({
  shape,
  category,
  color = "currentColor",
  x,
  y,
  width,
  height,
  title,
  className,
  preserveAspectRatio = "none",
}: SilhouetteProps) {
  const def = getShape(shape, category);
  const box = def.content;
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      preserveAspectRatio={preserveAspectRatio}
      role="img"
      aria-label={title ?? def.label}
      className={className}
    >
      <title>{title ?? def.label}</title>
      <g
        fill={color}
        transform={
          def.flip
            ? `translate(${box.x * 2 + box.w}, 0) scale(-1, 1)`
            : undefined
        }
      >
        {def.prims.map(renderPrim)}
      </g>
    </svg>
  );
}
