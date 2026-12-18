import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata, SITE } from "@/lib/seo/site";

export const metadata: Metadata = buildMetadata({
  title: "Terms of Use",
  description: "The terms that apply when you use the ScaleScope comparison tools and data.",
  path: "/terms",
});

const UPDATED = "11 December 2026";

export default function TermsPage() {
  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/terms/", label: "Terms of use" }]} />
      </div>
      <article className="container-page max-w-3xl pb-16">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">Terms of Use</h1>
        <p className="mt-2 text-xs text-ink-400">Last updated: {UPDATED}</p>

        <div className="prose-page mt-6">
          <h2>Use of the tools</h2>
          <p>
            The comparison tools are provided free of charge for personal and educational use. You may use
            the exported images in your own work, including commercial work, provided you do not present the
            figures as measured data or claim them as your own artwork.
          </p>

          <h2>Accuracy</h2>
          <p>
            Measurements are compiled from published sources and, in many cases, are reported rather than
            measured values. Dinosaur and large-animal figures are estimates with real uncertainty. The tools
            are illustrative and are not suitable for medical, ergonomic, engineering or safety decisions.
          </p>

          <h2>Prohibited use</h2>
          <ul>
            <li>Automated scraping that degrades the service for other users.</li>
            <li>Republishing the dataset wholesale as a competing product.</li>
            <li>Using the site to harass individuals, including by publishing comparisons intended to mock a person&apos;s body.</li>
          </ul>

          <h2>Intellectual property</h2>
          <p>
            The silhouette artwork is original and released under CC0 1.0. The site code, editorial text and
            the compiled dataset remain the property of {SITE.name}. Individual facts are not owned by anyone;
            the compilation and presentation are.
          </p>

          <h2>Third-party content</h2>
          <p>
            Source pages are linked for verification. We do not control those sites and are not responsible
            for their content or availability.
          </p>

          <h2>Limitation of liability</h2>
          <p>
            The service is provided “as is”, without warranties of any kind. To the extent permitted by law,
            we are not liable for any loss arising from use of the site or reliance on any figure published on it.
          </p>

          <h2>Changes</h2>
          <p>
            These terms may be updated; the date at the top of this page indicates the current version.
            Questions can be sent to <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or through the{" "}
            <Link href="/contact/">contact page</Link>.
          </p>
        </div>
      </article>
    </>
  );
}
