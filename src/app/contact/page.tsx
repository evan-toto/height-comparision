import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata, SITE } from "@/lib/seo/site";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description: "Report a data error, ask about a measurement source, or send a licensing question.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/contact/", label: "Contact" }]} />
      </div>
      <article className="container-page max-w-3xl pb-16">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">Contact</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-600">
          The fastest way to reach us is email. Data corrections get priority — please include the entity
          page and the source you are checking against.
        </p>

        <div className="card mt-6 p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-400">Email</p>
          <a href={`mailto:${SITE.email}`} className="mt-1 block text-lg font-semibold text-brand-600 hover:underline">
            {SITE.email}
          </a>
          <p className="mt-3 text-sm text-ink-500">
            Typical reply time is two to three working days.
          </p>
        </div>

        <div className="prose-page mt-8">
          <h2>What to include</h2>
          <ul>
            <li><strong>Data corrections:</strong> the page URL, the figure you believe is wrong, and a link to the source you are using.</li>
            <li><strong>Licensing:</strong> which asset or page, and the intended use.</li>
            <li><strong>Bugs:</strong> browser and device, plus what you expected to happen.</li>
          </ul>
          <h2>What we cannot help with</h2>
          <p>
            We do not provide medical, ergonomic or fitness advice, and we do not measure people. Reported
            heights of public figures are published as reported figures, not as verified measurements.
          </p>
        </div>
      </article>
    </>
  );
}
