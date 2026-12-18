import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata, SITE } from "@/lib/seo/site";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description:
    "What ScaleScope stores, what it does not store, and how analytics and advertising cookies are used.",
  path: "/privacy-policy",
});

const UPDATED = "11 December 2026";

export default function PrivacyPage() {
  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: "/privacy-policy/", label: "Privacy policy" }]} />
      </div>
      <article className="container-page max-w-3xl pb-16">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-xs text-ink-400">Last updated: {UPDATED}</p>

        <div className="prose-page mt-6">
          <h2>Summary</h2>
          <p>
            {SITE.name} does not require an account and does not store the comparisons you build. Everything
            you enter stays in your browser and, if you choose to share it, in the URL you copy.
          </p>

          <h2>Information we do not collect</h2>
          <ul>
            <li>No accounts, names, email addresses or passwords.</li>
            <li>No server-side record of the comparisons you create.</li>
            <li>No uploads. The site has no image or file upload feature.</li>
          </ul>

          <h2>Information stored in your browser</h2>
          <p>
            The comparison configuration is encoded into the page URL so that a shared link can restore it.
            Your browser history may therefore contain the comparisons you build. Nothing is sent to our
            servers by this mechanism.
          </p>

          <h2>Analytics</h2>
          <p>
            We use Google Analytics 4 to count page views and tool interactions, and Microsoft Clarity to
            understand how the interface is used. These services set cookies and receive your IP address and
            device information in aggregate form. Analytics events record things like the tool type, the number
            of subjects and the entity identifier — never free-text names you type into the custom fields.
          </p>

          <h2>Advertising</h2>
          <p>
            If advertising is enabled, Google AdSense may set cookies to serve and measure ads. Advertising is
            only enabled after the site has been reviewed and approved, and ads are never placed inside the
            comparison canvas or next to the tool controls. You can manage personalised advertising through
            your Google account settings.
          </p>

          <h2>Server logs</h2>
          <p>
            Our hosting provider records standard request logs, including IP address, user agent and requested
            URL, for security and reliability. These logs are retained for a short period and are not combined
            with analytics data.
          </p>

          <h2>Your rights</h2>
          <p>
            Because we do not hold personal accounts or comparison data, there is usually nothing to export or
            delete. For questions about analytics or advertising data, contact{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          </p>

          <h2>Children</h2>
          <p>
            The site is not directed at children under 13 and does not knowingly collect information from them.
          </p>

          <h2>Changes</h2>
          <p>
            Material changes to this policy will be reflected in the date at the top of this page.
          </p>
        </div>
      </article>
    </>
  );
}
