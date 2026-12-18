import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ComparisonCanvas } from "@/components/comparison/ComparisonCanvas";
import { AdSlot } from "@/components/ads/AdSlot";
import { DIMENSIONS } from "@/lib/comparison/dimensions";
import { layoutComparison } from "@/lib/comparison/layout";
import { formatFeetInches, formatLength, formatWeight } from "@/lib/comparison/units";
import { shapeForDimension } from "@/lib/silhouette/shapes";
import {
  COMPARISONS, comparisonsForEntity, getComparison, getValueCm, requireEntity,
} from "@/lib/data/repository";
import { buildMetadata, absoluteUrl } from "@/lib/seo/site";
import { measureValue } from "@/lib/data/measure";

export const dynamicParams = false;

export function generateStaticParams() {
  return COMPARISONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const preset = getComparison(slug);
  if (!preset) return { title: "Not found" };
  return buildMetadata({
    title: preset.title,
    description: preset.description,
    path: `/compare/${preset.slug}`,
    updatedAt: preset.updated_at,
  });
}

const COLORS = ["#1d4ed8", "#dc2626", "#0f766e", "#b45309"];

export default async function ComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const preset = getComparison(slug);
  if (!preset) notFound();

  const entities = preset.subjects.map(requireEntity);
  const dimension = preset.dimension;
  const meta = DIMENSIONS[dimension];
  const horizontal = meta.orientation === "horizontal";

  const subjects = entities.map((entity, index) => {
    const { aspect, span } = shapeForDimension(entity.silhouette, entity.category, dimension);
    return {
      id: entity.slug,
      name: entity.name,
      valueCm: getValueCm(entity, dimension) ?? 0,
      aspect,
      verticalSpan: (horizontal ? [0, 1] : span) as [number, number],
      horizontalSpan: (horizontal ? span : [0, 1]) as [number, number],
      color: COLORS[index % COLORS.length],
    };
  });

  const maxCm = subjects.reduce((m, s) => Math.max(m, s.valueCm), 0);
  const displayUnit: "m" | "cm" = maxCm >= 500 ? "m" : "cm";

  const layout = layoutComparison(subjects, dimension, {
    width: 960,
    height: horizontal ? 460 : 600,
    showRuler: true,
    padding: { top: 70, bottom: 66, left: 66, right: 26 },
  });

  const canvasSubjects = entities.map((entity, index) => ({
    id: entity.slug,
    name: entity.name,
    valueCm: getValueCm(entity, dimension) ?? 0,
    shape: entity.silhouette,
    category: entity.category,
    color: COLORS[index % COLORS.length],
    isCustom: false,
  }));

  const rows = entities.map((entity) => {
    const cm = getValueCm(entity, dimension) ?? 0;
    const weight = entity.measurements.find((m) => m.dimension === "weight");
    const range = measureValue(entity, dimension);
    return { entity, cm, weight, range };
  });

  const largest = rows.reduce((a, b) => (b.cm > a.cm ? b : a));
  const smallest = rows.reduce((a, b) => (b.cm < a.cm ? b : a));
  const sources = entities.flatMap((entity) =>
    entity.sources.map((source) => ({ ...source, entity: entity.name })),
  );
  const related = comparisonsForEntity(entities[0].slug)
    .filter((c) => c.slug !== preset.slug)
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: preset.title,
    description: preset.description,
    url: absoluteUrl(`/compare/${preset.slug}/`),
    dateModified: preset.updated_at,
    about: entities.map((entity) => ({ "@type": "Thing", name: entity.name })),
    isAccessibleForFree: true,
  };

  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs
          items={[
            { href: "/compare/giraffe-vs-human/", label: "Comparisons" },
            { href: `/compare/${preset.slug}/`, label: preset.title },
          ]}
        />
      </div>

      <article className="container-page pb-12">
        <header className="max-w-3xl">
          <p className="eyebrow">{meta.shortLabel} comparison</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
            {preset.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-600">{preset.intro}</p>
        </header>

        <div className="card mt-6 overflow-hidden">
          <div className="w-full overflow-x-auto">
            <ComparisonCanvas
              layout={layout}
              subjects={canvasSubjects}
              dimension={dimension}
              unit={displayUnit}
              showRuler
              showValues
            />
          </div>
          <p className="border-t border-ink-200 px-4 py-3 text-xs text-ink-500">
            Both subjects are drawn against a common {horizontal ? "horizontal axis" : "baseline"}, using{" "}
            {meta.shortLabel.toLowerCase()} only. {meta.caveat}
          </p>
        </div>

        <p className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-900">
          {preset.takeaway}
        </p>

        <AdSlot slotId="compare-below-canvas" />

        <section className="mt-8">
          <h2 className="text-xl font-bold tracking-tight text-ink-900">The numbers</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink-200 text-left text-xs uppercase tracking-wide text-ink-400">
                  <th className="py-2 pr-4 font-semibold">Subject</th>
                  <th className="py-2 pr-4 font-semibold">{meta.shortLabel}</th>
                  <th className="py-2 pr-4 font-semibold">Feet / inches</th>
                  <th className="py-2 pr-4 font-semibold">Range</th>
                  <th className="py-2 font-semibold">Weight</th>
                </tr>
              </thead>
              <tbody className="text-ink-700">
                {rows.map((row) => (
                  <tr key={row.entity.slug} className="border-b border-ink-100">
                    <td className="py-2.5 pr-4 font-semibold">
                      <Link href={`/${row.entity.category === "person" ? "people" : row.entity.category === "animal" ? "animals" : "dinosaurs"}/${row.entity.slug}/`} className="hover:text-brand-600">
                        {row.entity.name}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4">{formatLength(row.cm, displayUnit)}</td>
                    <td className="py-2.5 pr-4 text-ink-500">{formatFeetInches(row.cm)}</td>
                    <td className="py-2.5 pr-4 text-ink-500">
                      {row.range
                        ? `${formatLength(row.range[0], displayUnit)}–${formatLength(row.range[1], displayUnit)}`
                        : "—"}
                    </td>
                    <td className="py-2.5 text-ink-500">
                      {row.weight ? formatWeight(row.weight.value) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink-900">What this comparison shows</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              The gap between {largest.entity.name} and {smallest.entity.name} is{" "}
              {formatLength(largest.cm - smallest.cm, displayUnit)} on {meta.shortLabel.toLowerCase()}. That is{" "}
              {smallest.entity.name} reaching {((smallest.cm / largest.cm) * 100).toFixed(0)}% of{" "}
              {largest.entity.name}&apos;s measurement.
            </p>
            <h3 className="mt-5 text-base font-bold text-ink-900">Measurement definitions</h3>
            <dl className="mt-2 space-y-3">
              <div>
                <dt className="text-sm font-semibold text-ink-800">{meta.label}</dt>
                <dd className="text-sm leading-relaxed text-ink-600">{meta.definition}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-ink-800">Limits of this number</dt>
                <dd className="text-sm leading-relaxed text-ink-600">{meta.caveat}</dd>
              </div>
            </dl>

            <h3 className="mt-5 text-base font-bold text-ink-900">Sources</h3>
            <ul className="mt-2 space-y-1.5">
              {sources.map((source) => (
                <li key={`${source.id}-${source.entity}`} className="text-sm">
                  <a href={source.url} target="_blank" rel="noopener nofollow" className="text-brand-600 hover:underline">
                    {source.name}
                  </a>
                  <span className="text-ink-400"> · accessed {source.accessed_at}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="space-y-4">
            <div className="card p-5">
              <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Compare your own</h2>
              <p className="mt-2 text-sm text-ink-600">
                Open the tool with these subjects preloaded, then swap in your own measurements.
              </p>
              <Link
                href={`${preset.tool === "people" ? "/height-comparison/" : "/animal-size-comparison/"}?add=${preset.subjects.join(",")}&dim=${preset.dimension}`}
                className="btn btn-primary mt-3 w-full"
              >
                Open in the tool
              </Link>
            </div>

            {related.length ? (
              <div className="card p-5">
                <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Related comparisons</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {related.map((item) => (
                    <li key={item.slug}>
                      <Link href={`/compare/${item.slug}/`} className="text-ink-700 hover:text-brand-600">
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </section>
      </article>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
