import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonTool } from "@/components/comparison/ComparisonTool";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata } from "@/lib/seo/site";
import { toolCatalogue } from "@/lib/data/repository";
import { JsonLd, faqJsonLd } from "@/lib/seo/jsonld";

export const metadata: Metadata = buildMetadata({
  title: "Couple Height Comparison — See the Height Gap Between Two People",
  description:
    "Compare two heights side by side and see the gap in cm and inches, with a to-scale drawing you can share or export.",
  path: "/couple-height-comparison",
});

const FAQ = [
  {
    question: "What is the average height difference between couples?",
    answer:
      "In most large surveys the man is taller in roughly 90% of opposite-sex couples, with a typical difference of 10–15 cm. The two reference figures preloaded here (175 cm and 162 cm) use the US adult means, which differ by 13 cm.",
  },
  {
    question: "Can I use my own heights?",
    answer:
      "Yes. Replace either height by clicking its value on the chip and typing your own, or add another person above. The comparison updates immediately.",
  },
];

export default function CoupleHeightComparisonPage() {
  const catalogue = toolCatalogue(["person"], ["height"]);

  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/couple-height-comparison/", label: "Couple height comparison" }]} />
      </div>

      <section className="container-page pb-8">
        <p className="eyebrow">Two people</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
          Couple Height Comparison
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
          A quick starting point for two people. The canvas opens with the average adult man and woman,
          and you can swap either one for your own heights in seconds.
        </p>
      </section>

      <section className="container-page">
        <ComparisonTool
          entities={catalogue}
          tool="people"
          dimensions={["height"]}
          defaultDimension="height"
          initialSubjects={[
            { slug: "average-adult-man", name: "Average adult man", valueCm: 175 },
            { slug: "average-adult-woman", name: "Average adult woman", valueCm: 162 },
          ]}
        />
      </section>

      <section className="container-page max-w-3xl py-12">
        <div className="prose-page">
          <h2>What the drawing shows</h2>
          <p>
            Both figures stand on the same baseline and are scaled against the taller subject, so the gap you
            see is the real gap. The label under each name gives the difference directly, and switching units
            converts the whole comparison rather than just one label.
          </p>
          <h2>Why the height gap matters less than it looks</h2>
          <p>
            A 13 cm difference between two adults sounds large, but it is smaller than the 15–20 cm that
            typical footwear and posture can add or remove. Camera angle, step height and standing position
            all move the apparent gap in photographs by more than most people expect.
          </p>
          <p>
            For a single pair of numbers rather than a picture, use the{" "}
            <Link href="/height-difference-calculator/">height difference calculator</Link>. For three or more
            people, the <Link href="/height-comparison/">height comparison tool</Link> handles up to ten subjects.
          </p>
        </div>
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

      <JsonLd data={faqJsonLd(FAQ)} />
    </>
  );
}
