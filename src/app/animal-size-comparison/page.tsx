import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonTool } from "@/components/comparison/ComparisonTool";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd, faqJsonLd, webAppJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/site";
import { comparativeForDimension } from "@/lib/data/helpers";
import { toolCatalogue } from "@/lib/data/repository";
import { ANIMAL_TOOL_DIMENSIONS, DIMENSIONS } from "@/lib/comparison/dimensions";
import { formatLength } from "@/lib/comparison/units";

export const metadata: Metadata = buildMetadata({
  title: "Animal Size Comparison — Compare Animal Heights and Lengths",
  description:
    "Compare animal sizes to scale by shoulder height, body length, total length or wingspan. Sourced measurements, dimension definitions and a to-scale canvas.",
  path: "/animal-size-comparison",
});

const FAQ = [
  {
    question: "Why can't I mix body length and shoulder height?",
    answer:
      "They measure different things on different axes. A 6 m body length runs horizontally along the spine, while a 6 m shoulder height runs vertically from the ground. Putting both on one canvas would imply a comparison that does not exist.",
  },
  {
    question: "What is the difference between body length and total length?",
    answer:
      "Body length stops at the base of the tail. Total length continues to the tip. For long-tailed animals like crocodiles, monitors and many dinosaurs the two figures differ by a third or more.",
  },
  {
    question: "Are these maximum or average sizes?",
    answer:
      "Typical adult values, with the published range shown on each entity page. The plotted figure is a representative adult, not a record-holder and not an average of the extremes.",
  },
  {
    question: "Why do some animals only appear under one dimension?",
    answer:
      "Because that is the only dimension with a reliable source. A bird with a documented wingspan but no measured shoulder height will only appear in the wingspan view.",
  },
];

export default function AnimalSizeComparisonPage() {
  const catalogue = toolCatalogue(["animal", "dinosaur"], ANIMAL_TOOL_DIMENSIONS);
  const examples = comparativeForDimension("shoulder_height", 3);

  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/animal-size-comparison/", label: "Animal size comparison" }]} />
      </div>

      <section className="container-page pb-8">
        <p className="eyebrow">Animal tool</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
          Animal Size Comparison
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
          Pick a measurement, then compare animals on that dimension alone. Shoulder height draws vertically;
          body length, total length and wingspan draw horizontally. Incompatible measurements are never mixed
          on the same canvas.
        </p>
      </section>

      <section className="container-page">
        <ComparisonTool
          entities={catalogue}
          tool="animals"
          dimensions={ANIMAL_TOOL_DIMENSIONS}
          defaultDimension="shoulder_height"
          initialSubjects={[
            { slug: "giraffe", name: "Giraffe", valueCm: 300 },
            { slug: "african-elephant", name: "African Elephant", valueCm: 320 },
            { slug: "white-rhinoceros", name: "White Rhinoceros", valueCm: 180 },
          ]}
        />
      </section>

      <div className="container-page">
        <AdSlot slotId="animal-tool-below" />
      </div>

      <section className="container-page grid gap-10 py-12 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="prose-page">
          <h2>The four dimensions, and why they cannot be mixed</h2>
          <p>
            “How big is it?” has at least four different answers for a quadruped, and they do not scale
            together. A tiger is taller at the shoulder than a cheetah but shorter than a horse, while its
            total length including the tail tells a different ranking again.
          </p>

          <div className="my-5 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink-200 text-left text-xs uppercase tracking-wide text-ink-400">
                  <th className="py-2 pr-4 font-semibold">Dimension</th>
                  <th className="py-2 pr-4 font-semibold">Measured how</th>
                  <th className="py-2 font-semibold">Watch out for</th>
                </tr>
              </thead>
              <tbody className="text-ink-700">
                {ANIMAL_TOOL_DIMENSIONS.map((dimension) => (
                  <tr key={dimension} className="border-b border-ink-100 align-top">
                    <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">{DIMENSIONS[dimension].shortLabel}</td>
                    <td className="py-2.5 pr-4">{DIMENSIONS[dimension].definition}</td>
                    <td className="py-2.5 text-ink-500">{DIMENSIONS[dimension].caveat}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>How to read the drawing</h2>
          <p>
            In the vertical views every animal stands on the same ground line, so shoulder height can be read
            straight off the picture. In the horizontal views every animal starts at the same left origin and
            is drawn along a common axis, which is the correct way to compare length.
          </p>
          <p>
            Where a species is normally measured at the shoulder, the silhouette is aligned so that the
            shoulder point — not the top of the head — sits at the measured height. A giraffe therefore keeps
            its long neck above the measured line rather than having the neck counted twice.
          </p>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Largest at the shoulder</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {examples.map((row) => (
                <li key={row.slug} className="flex items-center justify-between gap-2">
                  <Link href={`/animals/${row.slug}/`} className="text-ink-700 hover:text-brand-600">
                    {row.name}
                  </Link>
                  <span className="text-ink-400">{formatLength(row.valueCm, "cm")}</span>
                </li>
              ))}
            </ul>
            <Link href="/animals/" className="mt-4 inline-block text-xs font-semibold text-brand-600 hover:underline">
              Browse all animals →
            </Link>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Also compare</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/dinosaurs/" className="text-ink-700 hover:text-brand-600">Dinosaur sizes</Link></li>
              <li><Link href="/animals/marine-animals/" className="text-ink-700 hover:text-brand-600">Marine animals</Link></li>
              <li><Link href="/animals/birds/" className="text-ink-700 hover:text-brand-600">Bird wingspans</Link></li>
              <li><Link href="/height-comparison/" className="text-ink-700 hover:text-brand-600">Human height comparison</Link></li>
            </ul>
          </div>
        </aside>
      </section>

      <section className="container-page pb-14">
        <h2 className="text-xl font-bold tracking-tight text-ink-900">Frequently asked questions</h2>
        <dl className="mt-4 divide-y divide-ink-200">
          {FAQ.map((item) => (
            <div key={item.question} className="py-4 first:pt-0">
              <dt className="text-sm font-semibold text-ink-900">{item.question}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <JsonLd
        data={webAppJsonLd({
          name: "Animal Size Comparison",
          description:
            "Compare animals to scale by shoulder height, body length, total length or wingspan.",
          path: "/animal-size-comparison",
          features: [
            "Four measurement dimensions with compatibility checks",
            "Vertical and horizontal proportional layouts",
            "Metric and imperial units",
            "Shareable URL state",
            "PNG export",
          ],
        })}
      />
      <JsonLd data={faqJsonLd(FAQ)} />
    </>
  );
}
