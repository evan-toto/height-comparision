import type { Metadata } from "next";
import Link from "next/link";
import { HeightDifferenceCalculator } from "@/components/comparison/HeightDifferenceCalculator";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { JsonLd, faqJsonLd, webAppJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/site";

export const metadata: Metadata = buildMetadata({
  title: "Height Difference Calculator — Convert and Compare Two Heights",
  description:
    "Enter two heights in cm, m, feet or inches and get the exact difference, the percentage gap and the ratio. Works with mixed units.",
  path: "/height-difference-calculator",
});

const FAQ = [
  {
    question: "Can I enter one height in feet and the other in centimetres?",
    answer:
      "Yes. Each field has its own unit selector, and both values are converted to centimetres before the difference is calculated. Mixed units are the most common source of error in manual comparisons, so the calculator does the conversion for you.",
  },
  {
    question: "What does the percentage figure mean?",
    answer:
      "It expresses the difference as a share of the shorter height. A 15 cm gap between 165 cm and 180 cm is 9.1%, because 15 is 9.1% of 165. The ratio line gives the same information as a simple multiple, for example 1.09 : 1.",
  },
  {
    question: "How is feet and inches handled?",
    answer:
      "Enter feet as a decimal, for example 5.75 for 5 ft 9 in. The result is shown in both centimetres and feet-and-inches so it can be checked either way.",
  },
];

export default function HeightDifferenceCalculatorPage() {
  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/height-difference-calculator/", label: "Height difference calculator" }]} />
      </div>

      <section className="container-page pb-8">
        <p className="eyebrow">Calculator</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
          Height Difference Calculator
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
          Two numbers in, one exact answer out: the difference in centimetres, feet and inches, the
          percentage gap and the height ratio. Mixed units are fine.
        </p>
      </section>

      <section className="container-page max-w-3xl">
        <HeightDifferenceCalculator />
      </section>

      <section className="container-page grid max-w-3xl gap-8 py-12">
        <div className="prose-page">
          <h2>When to use this instead of the comparison tool</h2>
          <p>
            This calculator is for numbers, not pictures. If you already know both heights and only want the
            gap, it is the fastest route. If you want to see how two bodies actually sit next to each other —
            or compare more than two — use the{" "}
            <Link href="/height-comparison/">height comparison tool</Link>.
          </p>

          <h2>How the difference is calculated</h2>
          <p>
            Both heights are normalised to centimetres using exact conversion factors (1 in = 2.54 cm,
            1 ft = 30.48 cm), then subtracted. Because the conversion is exact rather than rounded, entering
            5.75 ft and 175.26 cm produces a difference of zero rather than a small rounding artefact.
          </p>
          <p>
            The percentage is the gap divided by the shorter height, which is the more intuitive direction:
            a 10 cm gap is a much bigger deal between two children than between two adults.
          </p>

          <h2>Comparing more than two heights</h2>
          <p>
            The calculator handles a pair. For three or more subjects, including a visual scale and a
            sortable difference table, use the comparison tool.
          </p>
        </div>
      </section>

      <section className="container-page max-w-3xl pb-16">
        <h2 className="text-xl font-bold tracking-tight text-ink-900">Related tools</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          <li><Link href="/height-comparison/" className="card block p-4 text-sm font-semibold text-ink-800 hover:border-brand-300">Height comparison tool →</Link></li>
          <li><Link href="/couple-height-comparison/" className="card block p-4 text-sm font-semibold text-ink-800 hover:border-brand-300">Couple height comparison →</Link></li>
          <li><Link href="/animal-size-comparison/" className="card block p-4 text-sm font-semibold text-ink-800 hover:border-brand-300">Animal size comparison →</Link></li>
          <li><Link href="/people/" className="card block p-4 text-sm font-semibold text-ink-800 hover:border-brand-300">Browse people's heights →</Link></li>
        </ul>
      </section>

      <section className="container-page max-w-3xl pb-16">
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
          name: "Height Difference Calculator",
          description: "Calculate the exact difference between two heights, with mixed units.",
          path: "/height-difference-calculator",
          features: ["Mixed-unit input", "cm and ft/in output", "Percentage and ratio"],
        })}
      />
      <JsonLd data={faqJsonLd(FAQ)} />
    </>
  );
}
