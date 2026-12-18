export const SITE = {
  name: "ScaleScope",
  tagline: "Height & Animal Size Comparison Tools",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://seeheight.com").replace(/\/$/, ""),
  locale: "en_US",
  email: "hello@scalescope.app",
  twitter: "@scalescope",
  description:
    "Compare heights and animal sizes to scale. Add people or animals, see the true size difference, switch between cm, m, feet and inches, then share or export the result.",
} as const;

/** Absolute, trailing-slash-normalised URL for canonical tags and the sitemap. */
export function absoluteUrl(path = "/"): string {
  if (!path.startsWith("/")) path = `/${path}`;
  const withSlash = path.endsWith("/") ? path : `${path}/`;
  return `${SITE.url}${withSlash === "//" ? "/" : withSlash}`;
}

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  indexable?: boolean;
  type?: "website" | "article";
  updatedAt?: string;
}

export function buildMetadata({
  title,
  description,
  path,
  indexable = true,
  type = "website",
  updatedAt,
}: PageMetaInput) {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: indexable
      ? { index: true, follow: true, "max-image-preview": "large" as const }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE.name,
      locale: SITE.locale,
      type,
      ...(updatedAt ? { modifiedTime: updatedAt } : {}),
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
    },
  };
}
