import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesByCategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";
import { JsonLd, faqJsonLd } from "@/lib/seo/jsonld";

export const metadata: Metadata = buildMetadata({
  title: "Dinosaur Sizes — Length, Height and Weight Estimates",
  description:
    "How big were the famous dinosaurs? Estimated lengths, heights and masses for T. rex, Triceratops, Brachiosaurus and more, with the range and sources stated.",
  path: "/dinosaurs",
});

const FAQ = [
  {
    question: "How are dinosaur sizes estimated?",
    answer:
      "From the fossil skeleton: length is measured along the preserved vertebral column, with missing sections filled proportionally from related species. Height is measured at the hip. Mass comes from body-volume models, which is why weight estimates vary more than length estimates.",
  },
  {
    question: "Why do different sources give different lengths?",
    answer:
      "Because the specimens differ, the missing parts are reconstructed differently, and some publications quote a maximum while others quote a typical adult. Each entry here shows a range rather than a single headline figure.",
  },
  {
    question: "Was Velociraptor really human-sized?",
    answer:
      "No. The real animal was about 2 m long including the tail and roughly 60 cm at the hip — closer to a large turkey. The film version was scaled up considerably.",
  },
];

export default function DinosaursIndexPage() {
  const entities = getEntitiesByCategory("dinosaur");
  return (
    <CategoryLanding category="dinosaur" entities={entities} siblings={CATEGORY_GROUPS.dinosaur}>
      <section className="container-page pb-10">
        <h2 className="text-xl font-bold tracking-tight text-ink-900">Frequently asked questions</h2>
        <dl className="mt-4 divide-y divide-ink-200">
          {FAQ.map((item) => (
            <div key={item.question} className="py-4 first:pt-0">
              <dt className="text-sm font-semibold text-ink-900">{item.question}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.answer}</dd>
            </div>
          ))}
        </dl>
        <JsonLd data={faqJsonLd(FAQ)} />
      </section>
    </CategoryLanding>
  );
}
