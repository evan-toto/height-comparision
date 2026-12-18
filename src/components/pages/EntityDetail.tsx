import Link from "next/link";
import type { Category, Dimension, Entity, MeasurementType } from "@/types/content";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Silhouette } from "@/components/silhouette/Silhouette";
import { ScaleStrip } from "@/components/comparison/ScaleStrip";
import { AdSlot } from "@/components/ads/AdSlot";
import { ANIMAL_TOOL_DIMENSIONS, DIMENSIONS } from "@/lib/comparison/dimensions";
import { formatFeetInches, formatLength, formatWeight } from "@/lib/comparison/units";
import { shapeForDimension } from "@/lib/silhouette/shapes";
import {
  CATEGORY_GROUPS, comparisonsForEntity, getValueCm, hasProfile, measurementValueCm, relatedEntities,
} from "@/lib/data/repository";
import { absoluteUrl } from "@/lib/seo/site";

const TYPE_LABEL: Record<MeasurementType, string> = {
  adult_typical: "Typical adult",
  adult_mean: "Population mean",
  adult_max: "Recorded maximum",
  estimate: "Estimate",
  reported: "Reported figure",
};

const SECTION: Record<Category, { label: string; href: string; toolHref: string; toolLabel: string }> = {
  person: { label: "People", href: "/people/", toolHref: "/height-comparison/", toolLabel: "the height comparison tool" },
  animal: { label: "Animals", href: "/animals/", toolHref: "/animal-size-comparison/", toolLabel: "the animal size comparison" },
  dinosaur: { label: "Dinosaurs", href: "/dinosaurs/", toolHref: "/animal-size-comparison/", toolLabel: "the animal size comparison" },
};

const SOURCE_LABEL: Record<string, string> = {
  institutional_reference: "Institutional reference",
  encyclopedia: "Encyclopedia",
  scientific_paper: "Scientific paper",
  official_record: "Official record",
  field_guide: "Field guide",
};

function primaryDimension(entity: Entity): Dimension {
  const order: Dimension[] = ["height", "shoulder_height", "body_length", "total_length", "wingspan", "weight"];
  for (const dim of order) {
    if (getValueCm(entity, dim) !== undefined) return dim;
  }
  return "height";
}

export function EntityDetail({ entity }: { entity: Entity }) {
  const section = SECTION[entity.category];
  const dimension = primaryDimension(entity);
  const meta = DIMENSIONS[dimension];
  const valueCm = getValueCm(entity, dimension) ?? 0;
  const weight = entity.measurements.find((m) => m.dimension === "weight");
  const comparisons = comparisonsForEntity(entity.slug);
  // The animal tool only offers four length dimensions, so pick one it accepts.
  const toolDimension =
    entity.category === "person"
      ? "height"
      : (ANIMAL_TOOL_DIMENSIONS.find((d) => getValueCm(entity, d) !== undefined) ?? dimension);
  const related = relatedEntities(entity, 6);
  const { aspect } = shapeForDimension(entity.silhouette, entity.category, dimension);

  const vertical = meta.orientation === "vertical";
  const figureHeight = vertical ? 330 : Math.min(300, 420 / Math.max(0.6, aspect));
  const figureWidth = vertical ? 330 * aspect : 420;

  const contextItems =
    entity.category !== "person" && vertical
      ? [
          { name: entity.name, shape: entity.silhouette, category: entity.category, valueCm, color: "#0f766e", dimension },
          { name: "Adult man", shape: "human-male-front", category: "person" as const, valueCm: 175, color: "#94a3b8", dimension: "height" as Dimension },
        ]
      : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": entity.category === "person" ? "Person" : "Thing",
    name: entity.name,
    url: absoluteUrl(`/${entity.category === "person" ? "people" : entity.category === "animal" ? "animals" : "dinosaurs"}/${entity.slug}/`),
    description: entity.content.summary,
    ...(entity.category === "person"
      ? { height: { "@type": "QuantitativeValue", value: valueCm, unitCode: "CMT" } }
      : {
          additionalProperty: entity.measurements
            .filter((m) => m.unit !== "kg")
            .map((m) => ({
              "@type": "PropertyValue",
              name: DIMENSIONS[m.dimension].label,
              value: measurementValueCm(m),
              unitCode: "CMT",
            })),
        }),
  };

  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs
          items={[
            { href: section.href, label: section.label },
            ...(entity.subcategory !== "dinosaurs" && entity.subcategory !== "reference"
              ? [{
                  href: `/${entity.category === "person" ? "people" : "animals"}/${entity.subcategory}/`,
                  label:
                    CATEGORY_GROUPS[entity.category].find((g) => g.slug === entity.subcategory)?.title ??
                    entity.subcategory.replace(/-/g, " "),
                }]
              : []),
            { href: `/${entity.category === "person" ? "people" : entity.category === "animal" ? "animals" : "dinosaurs"}/${entity.slug}/`, label: entity.name },
          ]}
        />
      </div>

      <article className="container-page pb-12">
        <header className="max-w-3xl">
          <p className="eyebrow">{section.label.replace(/s$/, "")}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
            {entity.name} {dimension === "weight" ? "weight" : "size and measurements"}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-600">{entity.content.summary}</p>
        </header>

        <div className="mt-8 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="card flex min-h-[380px] items-center justify-center overflow-hidden bg-gradient-to-b from-ink-50 to-white p-4">
            <svg
              width={figureWidth}
              height={figureHeight}
              viewBox={`0 0 ${figureWidth} ${figureHeight}`}
              role="img"
              aria-label={`${entity.name} silhouette`}
              style={{ maxWidth: "100%", height: "auto", display: "block" }}
            >
              <Silhouette
                shape={entity.silhouette}
                category={entity.category}
                color="#1e293b"
                x={0}
                y={0}
                width={figureWidth}
                height={figureHeight}
                title={`${entity.name} outline`}
              />
            </svg>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Key figures</h2>
            <dl className="mt-3 divide-y divide-ink-100">
              {entity.measurements.filter((m) => m.unit !== "kg").map((m) => (
                <div key={m.dimension} className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-sm text-ink-600">{DIMENSIONS[m.dimension].shortLabel}</dt>
                  <dd className="text-right">
                    <span className="text-sm font-bold text-ink-900">
                      {formatLength(measurementValueCm(m), "cm")}
                    </span>
                    <span className="ml-2 text-xs text-ink-400">
                      {formatFeetInches(measurementValueCm(m))}
                    </span>
                  </dd>
                </div>
              ))}
              {weight ? (
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-sm text-ink-600">Body weight</dt>
                  <dd className="text-right text-sm font-bold text-ink-900">
                    {formatWeight(weight.value)}
                    <span className="ml-2 text-xs font-normal text-ink-400">
                      {weight.value >= 1000 ? `${Math.round(weight.value).toLocaleString("en-US")} kg` : ""}
                    </span>
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href={`${section.toolHref}?add=${entity.slug}&dim=${toolDimension}`}
                className="btn btn-primary"
              >
                Add to comparison
              </Link>
              <Link href={section.toolHref} className="btn btn-outline">
                Open {section.toolLabel.replace(/^the /, "")}
              </Link>
            </div>
          </div>
        </div>

        {contextItems ? (
          <div className="card mt-5 p-5">
            <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">
              {meta.shortLabel} next to an adult human
            </h2>
            <ScaleStrip items={contextItems} height={300} />
            <p className="mt-2 text-xs text-ink-400">
              Both figures share one baseline. The human is 175 cm tall; the {entity.name.toLowerCase()} is drawn
              using its {meta.shortLabel.toLowerCase()} measurement.
            </p>
          </div>
        ) : null}

        <AdSlot slotId="entity-below-figures" />

        <section className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_0.5fr]">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink-900">Measurements and how they are defined</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-ink-200 text-left text-xs uppercase tracking-wide text-ink-400">
                    <th className="py-2 pr-4 font-semibold">Measurement</th>
                    <th className="py-2 pr-4 font-semibold">Typical</th>
                    <th className="py-2 pr-4 font-semibold">Range</th>
                    <th className="py-2 font-semibold">Basis</th>
                  </tr>
                </thead>
                <tbody className="text-ink-700">
                  {entity.measurements.map((m) => (
                    <tr key={m.dimension} className="border-b border-ink-100 align-top">
                      <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">
                        {DIMENSIONS[m.dimension].shortLabel}
                      </td>
                      <td className="py-2.5 pr-4">
                        {m.unit === "kg" ? formatWeight(m.value) : formatLength(measurementValueCm(m), "cm")}
                      </td>
                      <td className="py-2.5 pr-4 text-ink-500">
                        {m.min_value !== undefined && m.max_value !== undefined
                          ? m.unit === "kg"
                            ? `${formatWeight(m.min_value)}–${formatWeight(m.max_value)}`
                            : `${formatLength(m.min_value, "cm")}–${formatLength(m.max_value, "cm")}`
                          : "—"}
                      </td>
                      <td className="py-2.5 text-ink-500">{TYPE_LABEL[m.measurement_type]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2 className="mt-8 text-xl font-bold tracking-tight text-ink-900">Measurement method</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">{entity.content.measurement_method}</p>

            {entity.content.facts?.length ? (
              <>
                <h2 className="mt-8 text-xl font-bold tracking-tight text-ink-900">Why this figure matters</h2>
                <ul className="mt-2 space-y-2">
                  {entity.content.facts.map((fact) => (
                    <li key={fact} className="flex gap-2 text-sm leading-relaxed text-ink-600">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
                      {fact}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            <h2 className="mt-8 text-xl font-bold tracking-tight text-ink-900">Sources</h2>
            <ul className="mt-2 space-y-2">
              {entity.sources.map((source) => (
                <li key={source.id} className="text-sm">
                  <a
                    href={source.url}
                    rel="noopener nofollow"
                    target="_blank"
                    className="font-medium text-brand-600 hover:underline"
                  >
                    {source.name}
                  </a>
                  <span className="text-ink-400">
                    {" "}· {SOURCE_LABEL[source.source_type] ?? source.source_type} · accessed {source.accessed_at}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-400">
              Figures are cross-checked against the sources above. If a source reports a range, the range is
              shown rather than collapsed into a single number.
            </p>
          </div>

          <aside className="space-y-4">
            {comparisons.length ? (
              <div className="card p-5">
                <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Featured comparisons</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {comparisons.map((comparison) => (
                    <li key={comparison.slug}>
                      <Link href={`/compare/${comparison.slug}/`} className="text-ink-700 hover:text-brand-600">
                        {comparison.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="card p-5">
              <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Similar sizes</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {related.map((item) => {
                  const href = `/${item.category === "person" ? "people" : item.category === "animal" ? "animals" : "dinosaurs"}/${item.slug}/`;
                  const itemValue = getValueCm(item, dimension);
                  return (
                    <li key={item.slug} className="flex items-center justify-between gap-2">
                      {hasProfile(item) ? (
                        <Link href={href} className="text-ink-700 hover:text-brand-600">{item.name}</Link>
                      ) : (
                        <span className="text-ink-600">{item.name}</span>
                      )}
                      {itemValue !== undefined ? (
                        <span className="text-xs text-ink-400">{formatLength(itemValue, "cm")}</span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </section>
      </article>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
