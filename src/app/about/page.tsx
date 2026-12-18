import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata, SITE } from "@/lib/seo/site";

export const metadata: Metadata = buildMetadata({
  title: "About ScaleScope — Data, Method and Limitations",
  description:
    "How ScaleScope compares heights and animal sizes, where the measurements come from, how silhouettes are produced and what the site deliberately does not do.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/about/", label: "About" }]} />
      </div>
      <article className="container-page max-w-3xl pb-16">
        <p className="eyebrow">About</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
          About {SITE.name}
        </h1>
        <div className="prose-page mt-6">
          <p>
            {SITE.name} is a small set of visual comparison tools. The idea is simple: a number such as
            “500 cm” means very little on its own, but a giraffe standing next to a person at the same scale
            communicates it instantly. Everything on the site exists to produce that drawing honestly.
          </p>

          <h2>How the comparison works</h2>
          <p>
            Every measurement is converted to centimetres and stored that way. When you build a comparison,
            the engine finds the largest value, computes a single scale factor, and draws each subject against
            a shared baseline. Display units are applied afterwards, so switching from centimetres to feet
            changes the labels but never the geometry.
          </p>
          <p>
            Silhouettes are drawn in the same coordinate space as the data. Where a species is normally
            measured at the shoulder, the artwork is aligned so that the shoulder point — not the top of the
            head — sits on the measured line. That is why a giraffe shows two metres of neck above its
            shoulder-height figure instead of having the neck counted twice.
          </p>

          <h2>Where the numbers come from</h2>
          <p>
            Each entity page lists its sources, the date they were accessed and the measurement definition
            used. Where a source gives a range, the range is published rather than collapsed into a single
            misleading number.
          </p>
          <ul>
            <li><strong>Public figures.</strong> Reported heights from reference sources. These are not measured values and can be off by several centimetres.</li>
            <li><strong>Animals.</strong> Typical adult measurements from species accounts, with the range between small females and large males stated.</li>
            <li><strong>Dinosaurs.</strong> Estimates from fossil reconstructions, with the published range and the method noted.</li>
          </ul>

          <h2>What the site does not do</h2>
          <p>
            There are no accounts, no uploads and no user-generated content. Comparisons live in the URL you
            share, not in a database. The site does not mix incompatible dimensions on one canvas: shoulder
            height, body length, total length and wingspan are separate measurements and stay separate.
          </p>

          <h2>Silhouettes and licensing</h2>
          <p>
            All silhouettes are original artwork generated from the site&apos;s own parametric shape library and
            released under CC0 1.0. The licence record for every asset is kept alongside the source code.
          </p>

          <h2>Editorial policy</h2>
          <p>
            Pages are published individually after their data and sources are checked. There is no automated
            page generation from entity combinations, because a page that only swaps two names has no value
            to a reader.
          </p>
          <p>
            Found a figure that looks wrong? <Link href="/contact/">Tell us</Link> and include the source you
            are comparing against.
          </p>
        </div>
      </article>
    </>
  );
}
