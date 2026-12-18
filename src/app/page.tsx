import type { Metadata } from "next";
import Link from "next/link";
import { ScaleStrip } from "@/components/comparison/ScaleStrip";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { JsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { SITE, absoluteUrl } from "@/lib/seo/site";
import { COMPARISONS, CATEGORY_GROUPS, ENTITIES, getValueCm } from "@/lib/data/repository";
import { DIMENSIONS } from "@/lib/comparison/dimensions";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} — Compare Heights and Animal Sizes to Scale` },
  description:
    "Free visual comparison tools: put people or animals side by side to scale, switch between cm, metres, feet and inches, share the result and export a PNG.",
  alternates: { canonical: absoluteUrl("/") },
  robots: { index: true, follow: true, "max-image-preview": "large" },
};

const FAQ = [
  {
    question: "How does the height comparison tool work?",
    answer:
      "Add up to ten subjects, either from the built-in list of people or as custom heights. The canvas converts every value to centimetres, finds the tallest subject and scales all figures against the same baseline, so relative size is preserved exactly.",
  },
  {
    question: "Can I compare animals with different measurements?",
    answer:
      "Only measurements that use the same definition can share a canvas. Shoulder height, body length, total length and wingspan are treated as separate dimensions, because a 5 m body length and a 5 m shoulder height describe very different things.",
  },
  {
    question: "Where do the measurements come from?",
    answer:
      "Every entity page lists its sources with an access date and states the measurement definition. Public-figure heights are reported figures rather than measured ones, and dinosaur sizes are estimates with a stated range.",
  },
  {
    question: "Is the tool free, and do I need an account?",
    answer:
      "It is free and needs no account. Comparisons are stored in the share URL, not on a server, so nothing you enter is saved to our database.",
  },
];

// Every figure here is a total standing height, so the strip is a fair comparison.
const HERO_ITEMS = [
  { name: "Adult man", shape: "human-male-front", category: "person" as const, valueCm: 175, color: "#1d4ed8" },
  { name: "Ostrich", shape: "ostrich-side", category: "animal" as const, valueCm: 250, color: "#0f766e" },
  { name: "Elephant", shape: "elephant-side", category: "animal" as const, valueCm: 330, color: "#b45309" },
  { name: "Giraffe", shape: "giraffe-side", category: "animal" as const, valueCm: 500, color: "#dc2626" },
];

export default function HomePage() {
  const popular = COMPARISONS.slice(0, 9);
  const peopleCount = ENTITIES.filter((e) => e.category === "person").length;
  const animalCount = ENTITIES.filter((e) => e.category === "animal").length;

  return (
    <>
      <section className="border-b border-ink-200 bg-gradient-to-b from-brand-50/70 to-white">
        <div className="container-page grid gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
          <div>
            <p className="eyebrow">Visual comparison tools</p>
            <h1 className="mt-3 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-ink-950 sm:text-[3.25rem]">
              Compare heights and animal sizes, drawn to scale
            </h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink-600">
              Put people, animals or your own measurements side by side on one baseline. See the real
              difference, switch between centimetres, metres, feet and inches, then share the result or
              download it as an image.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/height-comparison/" className="btn btn-primary px-5 py-3 text-[15px]">
                Compare heights
              </Link>
              <Link href="/animal-size-comparison/" className="btn btn-outline px-5 py-3 text-[15px]">
                Compare animal sizes
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink-400">
              {peopleCount} people · {animalCount} animals · {COMPARISONS.length} ready-made comparisons · no sign-up
            </p>
          </div>

          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-ink-500">To scale</p>
              <p className="text-xs text-ink-500">standing height · max 5.0 m</p>
            </div>
            <ScaleStrip items={HERO_ITEMS} height={280} />
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="text-2xl font-bold tracking-tight text-ink-900">Two tools, one comparison engine</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-600">
          Both tools normalise every measurement to centimetres, then draw each subject against a shared
          baseline. The only difference is which measurements are offered.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Link href="/height-comparison/" className="card group p-6 transition-colors hover:border-brand-300">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 3v18M8 7h8M8 17h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
              <h3 className="text-lg font-bold text-ink-900 group-hover:text-brand-700">Height Comparison</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-600">
              Pick a male, female or child figure, type a height, and see everyone on the same baseline.
              Convert the whole comparison between cm, m, ft and in with one click.
            </p>
            <p className="mt-4 text-sm font-semibold text-brand-600">Open the height tool →</p>
          </Link>

          <Link href="/animal-size-comparison/" className="card group p-6 transition-colors hover:border-brand-300">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M3 17c3-6 6-9 9-9s6 3 9 9M3 17h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
              <h3 className="text-lg font-bold text-ink-900 group-hover:text-emerald-700">Animal Size Comparison</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-600">
              Filter by shoulder height, body length, total length or wingspan. Only animals measured the
              same way can share a canvas, so the picture never misleads.
            </p>
            <p className="mt-4 text-sm font-semibold text-emerald-700">Open the animal tool →</p>
          </Link>
        </div>
      </section>

      <section className="border-y border-ink-200 bg-ink-50">
        <div className="container-page py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink-900">Popular comparisons</h2>
              <p className="mt-1 text-sm text-ink-600">Fully sourced pages with a to-scale drawing and a data table.</p>
            </div>
            <Link href="/compare/giraffe-vs-human/" className="text-sm font-semibold text-brand-600 hover:underline">
              Browse all comparisons →
            </Link>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((comparison) => (
              <li key={comparison.slug}>
                <Link
                  href={`/compare/${comparison.slug}/`}
                  className="card block h-full p-4 transition-colors hover:border-brand-300"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-ink-400">
                    {DIMENSIONS[comparison.dimension].shortLabel}
                  </p>
                  <p className="mt-1 text-[15px] font-bold leading-snug text-ink-900">{comparison.title}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-500">{comparison.takeaway}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="text-2xl font-bold tracking-tight text-ink-900">Browse the dataset</h2>
        <p className="mt-1 text-sm text-ink-600">
          Every entry can be added to the comparison tool. Entries with a source-checked profile also have their own page.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {(["person", "animal", "dinosaur"] as const).map((category) => {
            const groups = CATEGORY_GROUPS[category];
            const name = category === "person" ? "People" : category === "animal" ? "Animals" : "Dinosaurs";
            const href = category === "person" ? "/people/" : category === "animal" ? "/animals/" : "/dinosaurs/";
            const count = ENTITIES.filter((e) => e.category === category).length;
            return (
              <div key={category} className="card p-5">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-lg font-bold text-ink-900">{name}</h3>
                  <span className="text-xs text-ink-400">{count} entries</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-500">
                  {category === "person"
                    ? "Reported heights with the source behind each figure."
                    : category === "animal"
                      ? "Shoulder height, body length and wingspan, measured separately."
                      : "Estimated lengths and heights with the published range stated."}
                </p>
                <ul className="mt-3 space-y-1.5">
                  {groups.map((group) => (
                    <li key={group.slug}>
                      <Link
                        href={category === "person" ? `/people/${group.slug}/` : category === "animal" ? `/animals/${group.slug}/` : "/dinosaurs/"}
                        className="text-sm text-ink-600 hover:text-brand-600"
                      >
                        {group.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={href} className="mt-4 inline-block text-xs font-semibold text-brand-600 hover:underline">
                  See all {name.toLowerCase()} →
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-ink-200">
        <div className="container-page grid gap-8 py-14 md:grid-cols-3">
          {[
            {
              step: "1",
              title: "Add subjects",
              body: "Search the built-in list or type your own height. Ten subjects maximum, no account needed.",
            },
            {
              step: "2",
              title: "Read the scale",
              body: "Everything is converted to a single unit and drawn against one baseline, with the difference shown next to each name.",
            },
            {
              step: "3",
              title: "Share or export",
              body: "The share link carries the whole comparison in the URL. The PNG export contains the figures, names and units.",
            },
          ].map((item) => (
            <div key={item.step}>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink-900 text-sm font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-3 text-base font-bold text-ink-900">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page pb-16">
        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-bold tracking-tight text-ink-900">Common questions</h2>
          <dl className="mt-4 divide-y divide-ink-200">
            {FAQ.map((item) => (
              <div key={item.question} className="py-4 first:pt-0 last:pb-0">
                <dt className="text-sm font-semibold text-ink-900">{item.question}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page pb-20">
        <div className="rounded-2xl bg-ink-900 p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold tracking-tight text-white">Start a comparison</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-ink-300">
            Two clicks gets you a to-scale drawing, a difference table and a shareable link.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/height-comparison/" className="btn bg-white px-5 py-3 text-ink-900 hover:bg-ink-100">
              Height comparison
            </Link>
            <Link href="/animal-size-comparison/" className="btn border border-white/25 px-5 py-3 text-white hover:bg-white/10">
              Animal size comparison
            </Link>
          </div>
        </div>
      </section>

      <JsonLd data={faqJsonLd(FAQ)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE.name,
          url: SITE.url,
          description: SITE.description,
        }}
      />
    </>
  );
}
