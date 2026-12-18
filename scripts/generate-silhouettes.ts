/**
 * Writes every silhouette to public/silhouettes/<group>/<shape>.svg so the
 * artwork is crawlable, cacheable and available for open-graph usage.
 *
 * Run: pnpm gen:silhouettes
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { SHAPES, shapeToSvgDocument } from "../src/lib/silhouette/shapes";

const GROUP: Record<string, string> = {
  person: "people",
  animal: "animals",
  dinosaur: "dinosaurs",
};

const root = resolve(process.cwd(), "public/silhouettes");
let written = 0;

for (const shape of Object.values(SHAPES)) {
  const group = GROUP[shape.category] ?? "animals";
  const file = resolve(root, group, `${shape.key}.svg`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, shapeToSvgDocument(shape), "utf8");
  written += 1;
}

console.log(`Wrote ${written} silhouettes to public/silhouettes/`);
