import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonTool } from "@/components/comparison/ComparisonTool";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd, faqJsonLd, webAppJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/site";
import { comparisonsForTool, toolCatalogue } from "@/lib/data/repository";
import { DIMENSIONS } from "@/lib/comparison/dimensions";

export const metadata: Metadata = buildMetadata({
  title: "Height Comparison Tool — Compare Heights to Scale",
  description:
    "Compare up to ten heights on one baseline. Add people or custom heights, switch between cm, metres, feet and inches, share the comparison and download a PNG.",
  path: "/height-comparison",
});

const FAQ = [
  {
    question: "How many people can I compare at once?",
    answer:
      "Up to ten. Each extra subject gets its own column and the whole set is rescaled so the tallest figure always fits the canvas, which keeps every silhouette proportional.",
  },
  {
    question: "Are the heights measured or reported?",
    answer:
      "Reported. Public figures rarely publish a measured height, so the values here come from the height most commonly recorded in reference sources. To use your own measurement, pick a figure above and type your height into the height field.",
  },
  {
    question: "Why does the difference label show centimetres when I picked feet?",
    answer:
      "Every value is stored in centimetres internally and converted only for display. Switching the unit re-renders the same data, so the comparison never drifts.",
  },
  {
    question: "Can I compare a child with an adult?",
    answer:
      "Yes. Add the adult from the list and use a custom subject for the child. Children's heights grow quickly, so note the date of any measurement you enter.",
  },
];

export default function HeightComparisonPage() {
  const catalogue = toolCatalogue(["person"], ["height"]);
  const popular = comparisonsForTool("people", 6);
  const featured = ["tom-cruise", "dwayne-johnson", "taylor-swift", "ariana-grande"];

  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/height-comparison/", label: "Height comparison" }]} />
      </div>

      <section className="container-page pb-8">
        <p className="eyebrow">Height tool</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
          Height Comparison Tool
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
          Add up to ten people and see them drawn to the same scale. Heights convert between centimetres,
          metres, feet and inches instantly, and every subject is plotted against one shared baseline so
          the difference you see is the real one.
        </p>
      </section>

      <section className="container-page">
        <ComparisonTool
          entities={catalogue}
          tool="people"
          dimensions={["height"]}
          defaultDimension="height"
          initialSubjects={[
            { slug: "tom-cruise", name: "Tom Cruise", valueCm: 170 },
            { slug: "dwayne-johnson", name: "Dwayne Johnson", valueCm: 196 },
          ]}
        />
      </section>

      <div className="container-page">
        <AdSlot slotId="height-tool-below" />
      </div>

      <section className="container-page grid gap-10 py-12 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="prose-page">
          <h2>How to use the height comparison tool</h2>
          <ol className="mb-4 list-decimal space-y-2 pl-5">
            <li>Pick a figure above, type a height and press Enter — or search the people list by name.</li>
            <li>Pick a display unit — centimetres, metres, feet or inches. The drawing does not change, only the labels.</li>
            <li>Read the difference under each name. Negative values mean that subject is shorter than the tallest.</li>
            <li>Use <strong>Share</strong> to copy a link that restores the whole comparison, or <strong>Download PNG</strong> to export the canvas.</li>
          </ol>

          <h2>How height is measured</h2>
          <p>
            Standing height is the vertical distance from the floor to the top of the head, without shoes.
            That sounds trivial, but three things move the number by more than most people expect:
          </p>
          <ul>
            <li><strong>Time of day.</strong> Spinal discs compress under load, so almost everyone measures 1–2 cm shorter in the evening.</li>
            <li><strong>Posture and footwear.</strong> A relaxed stance can lose 2–3 cm; thick soles can add 4 cm or more.</li>
            <li><strong>Self-reporting.</strong> Survey data consistently shows men over-reporting and women under-reporting height.</li>
          </ul>
          <p>
            Because of this, a reported height and a measured height should not be treated as the same
            number. Each entry states which one it uses.
          </p>

          <h2>Unit conversion used by the tool</h2>
          <div className="my-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink-200 text-left text-xs uppercase tracking-wide text-ink-400">
                  <th className="py-2 pr-4 font-semibold">Unit</th>
                  <th className="py-2 pr-4 font-semibold">In centimetres</th>
                  <th className="py-2 font-semibold">Example</th>
                </tr>
              </thead>
              <tbody className="text-ink-700">
                {[
                  ["1 mm", "0.1 cm", "12.7 mm = half an inch"],
                  ["1 cm", "1 cm", "170 cm"],
                  ["1 m", "100 cm", "1.75 m"],
                  ["1 in", "2.54 cm", "70 in"],
                  ["1 ft", "30.48 cm", "5 ft 9 in = 175.3 cm"],
                ].map(([unit, cm, example]) => (
                  <tr key={unit} className="border-b border-ink-100">
                    <td className="py-2 pr-4 font-medium">{unit}</td>
                    <td className="py-2 pr-4">{cm}</td>
                    <td className="py-2 text-ink-500">{example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Popular people</h2>
            <ul className="mt-3 space-y-2">
              {featured.map((slug) => {
                const person = catalogue.find((e) => e.slug === slug);
                if (!person) return null;
                return (
                  <li key={slug} className="flex items-center justify-between gap-2 text-sm">
                    <Link href={`/people/${slug}/`} className="text-ink-700 hover:text-brand-600">
                      {person.name}
                    </Link>
                    <span className="text-ink-400">{DIMENSIONS.height.shortLabel} {person.values.height} cm</span>
                  </li>
                );
              })}
            </ul>
            <Link href="/people/" className="mt-4 inline-block text-xs font-semibold text-brand-600 hover:underline">
              Browse all people →
            </Link>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-widest text-ink-400">Related tools</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/animal-size-comparison/" className="text-ink-700 hover:text-brand-600">Animal size comparison</Link></li>
              <li><Link href="/height-difference-calculator/" className="text-ink-700 hover:text-brand-600">Height difference calculator</Link></li>
              <li><Link href="/couple-height-comparison/" className="text-ink-700 hover:text-brand-600">Couple height comparison</Link></li>
            </ul>
          </div>
        </aside>
      </section>

      <section className="border-y border-ink-200 bg-ink-50">
        <div className="container-page py-12">
          <h2 className="text-xl font-bold tracking-tight text-ink-900">Popular height comparisons</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((comparison) => (
              <li key={comparison.slug}>
                <Link href={`/compare/${comparison.slug}/`} className="card block h-full p-4 hover:border-brand-300">
                  <p className="text-[15px] font-bold leading-snug text-ink-900">{comparison.title}</p>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-500">{comparison.takeaway}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-12">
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
          name: "Height Comparison Tool",
          description:
            "Compare up to ten heights to scale, convert units, share the comparison and export a PNG.",
          path: "/height-comparison",
          features: [
            "Up to 10 subjects on one baseline",
            "cm, m, ft and in conversion",
            "Difference and percentage calculation",
            "Shareable URL state",
            "PNG export",
          ],
        })}
      />
      <JsonLd data={faqJsonLd(FAQ)} />
    </>
  );
}
