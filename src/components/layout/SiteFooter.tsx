import Link from "next/link";
import { SITE } from "@/lib/seo/site";

const GROUPS = [
  {
    title: "Tools",
    links: [
      { href: "/height-comparison/", label: "Height comparison" },
      { href: "/animal-size-comparison/", label: "Animal size comparison" },
      { href: "/height-difference-calculator/", label: "Height difference calculator" },
      { href: "/couple-height-comparison/", label: "Couple height comparison" },
    ],
  },
  {
    title: "Browse",
    links: [
      { href: "/people/", label: "People" },
      { href: "/animals/", label: "Animals" },
      { href: "/dinosaurs/", label: "Dinosaurs" },
      { href: "/compare/giraffe-vs-human/", label: "Popular comparisons" },
    ],
  },
  {
    title: "Site",
    links: [
      { href: "/about/", label: "About" },
      { href: "/contact/", label: "Contact" },
      { href: "/privacy-policy/", label: "Privacy policy" },
      { href: "/terms/", label: "Terms of use" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-ink-200 bg-ink-50">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-base font-bold text-ink-900">{SITE.name}</p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-500">
            Visual height and animal size comparisons, drawn to scale from sourced measurements.
          </p>
          <p className="mt-4 text-xs text-ink-400">
            Measurements are reported figures with sources on each entity page. Comparisons are
            illustrative, not clinical measurements.
          </p>
        </div>
        {GROUPS.map((group) => (
          <div key={group.title}>
            <p className="text-xs font-bold uppercase tracking-widest text-ink-400">{group.title}</p>
            <ul className="mt-3 space-y-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-ink-600 hover:text-brand-600">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-ink-200">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
          <p>Silhouettes are original artwork released under CC0 1.0.</p>
        </div>
      </div>
    </footer>
  );
}
