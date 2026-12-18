/**
 * Data gate for the build pipeline. Fails when a public measurement lacks a
 * source, a value is impossible, or a comparison mixes incompatible
 * dimensions — the three ways this dataset can go quietly wrong.
 *
 * Run: pnpm validate:data
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SHAPES } from "../src/lib/silhouette/shapes";

type Measurement = {
  dimension: string;
  value: number;
  unit: string;
  measurement_type: string;
  min_value?: number;
  max_value?: number;
};
type Entity = {
  id: string;
  slug: string;
  name: string;
  category: string;
  silhouette: string;
  measurements: Measurement[];
  sources: Array<{ name: string; url: string; accessed_at: string }>;
  content: { summary: string; measurement_method: string };
  seo: { indexable: boolean; title: string; description: string };
  status: string;
};
type Preset = {
  slug: string;
  dimension: string;
  subjects: string[];
  intro: string;
  takeaway: string;
};

const read = (path: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8"));

const entities: Entity[] = [
  ...read("src/data/entities/people.json"),
  ...read("src/data/entities/animals.json"),
  ...read("src/data/entities/dinosaurs.json"),
];
const presets: Preset[] = read("src/data/comparisons/featured.json");

const errors: string[] = [];
const warnings: string[] = [];
const fail = (message: string) => errors.push(message);

const DIMENSIONS = new Set([
  "height",
  "shoulder_height",
  "body_length",
  "total_length",
  "wingspan",
  "weight",
]);
const UNITS = new Set(["mm", "cm", "m", "in", "ft", "kg"]);

const ids = new Set<string>();
const slugs = new Set<string>();

for (const entity of entities) {
  const label = `${entity.category}/${entity.slug}`;

  if (ids.has(entity.id)) fail(`${label}: duplicate id ${entity.id}`);
  ids.add(entity.id);
  if (slugs.has(entity.slug)) fail(`${label}: duplicate slug`);
  slugs.add(entity.slug);

  if (!/^[a-z0-9-]+$/.test(entity.slug)) fail(`${label}: slug is not URL safe`);
  if (!SHAPES[entity.silhouette]) fail(`${label}: unknown silhouette ${entity.silhouette}`);

  if (!entity.measurements.length) fail(`${label}: no measurements`);

  const seen = new Set<string>();
  for (const m of entity.measurements) {
    const dim = `${label} ${m.dimension}`;
    if (seen.has(m.dimension)) fail(`${dim}: duplicated measurement`);
    seen.add(m.dimension);
    if (!DIMENSIONS.has(m.dimension)) fail(`${dim}: unknown dimension`);
    if (!UNITS.has(m.unit)) fail(`${dim}: unknown unit ${m.unit}`);
    if (!Number.isFinite(m.value) || m.value <= 0) fail(`${dim}: value must be positive`);
    if (m.dimension === "weight" && m.unit !== "kg") fail(`${dim}: weight must use kg`);
    if (m.dimension !== "weight" && m.unit === "kg") fail(`${dim}: length cannot use kg`);
    if (m.min_value !== undefined && m.max_value !== undefined) {
      if (m.min_value > m.max_value) fail(`${dim}: min > max`);
      if (m.value < m.min_value || m.value > m.max_value) {
        fail(`${dim}: value ${m.value} outside ${m.min_value}-${m.max_value}`);
      }
    }
  }

  if (!entity.sources.length) fail(`${label}: no sources`);
  for (const source of entity.sources) {
    if (!source.url.startsWith("https://")) fail(`${label}: source url must be https`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(source.accessed_at)) {
      fail(`${label}: source access date must be YYYY-MM-DD`);
    }
    if (!source.name) fail(`${label}: source has no name`);
  }

  if (entity.content.summary.length < 40) warnings.push(`${label}: short summary`);
  if (entity.content.measurement_method.length < 30) {
    fail(`${label}: measurement definition is missing`);
  }

  if (entity.seo.indexable) {
    if (entity.status !== "published") fail(`${label}: indexable but not published`);
    if (entity.seo.description.length < 40) fail(`${label}: short meta description`);
    if (entity.seo.title.length < 10) fail(`${label}: short meta title`);
  }
}

const bySlug = new Map(entities.map((e) => [e.slug, e]));

for (const preset of presets) {
  const label = `compare/${preset.slug}`;
  if (preset.subjects.length < 2) fail(`${label}: needs at least two subjects`);
  if (preset.intro.length < 40) fail(`${label}: intro is too short`);
  if (preset.takeaway.length < 30) fail(`${label}: takeaway is too short`);

  for (const slug of preset.subjects) {
    const entity = bySlug.get(slug);
    if (!entity) {
      fail(`${label}: unknown entity ${slug}`);
      continue;
    }
    const measurement = entity.measurements.find((m) => m.dimension === preset.dimension);
    if (!measurement) {
      fail(`${label}: ${slug} has no ${preset.dimension} measurement`);
    }
  }
}

const indexable = entities.filter((e) => e.seo.indexable && e.status === "published");
const summary = [
  `Entities: ${entities.length} (${indexable.length} indexable)`,
  `Presets:  ${presets.length}`,
  `Shapes:   ${Object.keys(SHAPES).length}`,
];

for (const line of summary) console.log(line);

if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const warning of warnings.slice(0, 20)) console.log(`  - ${warning}`);
}

if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log("\nData validation passed.");
