import type { Metadata } from "next";
import { Silhouette } from "@/components/silhouette/Silhouette";
import { SHAPES } from "@/lib/silhouette/shapes";

export const metadata: Metadata = {
  title: "Silhouette library",
  robots: { index: false, follow: false },
};

export default function SilhouettesPage() {
  const shapes = Object.values(SHAPES);
  return (
    <div className="container-page py-10">
      <h1 className="text-2xl font-bold">Silhouette library ({shapes.length})</h1>
      <p className="mt-1 text-sm text-ink-500">
        Internal QA page. Rendered at a fixed 140 px height so proportions between shapes are comparable.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {shapes.map((shape) => {
          const aspect = shape.content.w / shape.content.h;
          const h = 140;
          const w = Math.min(200, Math.max(28, h * aspect));
          const width = aspect > 1.4 ? 200 : w;
          const height = aspect > 1.4 ? width / aspect : h;
          return (
            <div key={shape.key} className="card p-3">
              <div className="flex h-[170px] items-end justify-center">
                <Silhouette
                  shape={shape.key}
                  category={shape.category}
                  color="#1e293b"
                  width={width}
                  height={height}
                  preserveAspectRatio="xMidYMax meet"
                />
              </div>
              <p className="mt-2 truncate text-xs font-semibold text-ink-800">{shape.key}</p>
              <p className="text-[10px] text-ink-400">{Math.round(shape.content.w)}×{Math.round(shape.content.h)} cm</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
