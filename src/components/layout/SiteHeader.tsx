import Link from "next/link";

const NAV = [
  { href: "/height-comparison/", label: "Height" },
  { href: "/animal-size-comparison/", label: "Animal size" },
  { href: "/height-difference-calculator/", label: "Calculator" },
  { href: "/couple-height-comparison/", label: "Couples" },
  { href: "/people/", label: "People" },
  { href: "/animals/", label: "Animals" },
  { href: "/dinosaurs/", label: "Dinosaurs" },
];

const COMPACT = [
  { href: "/height-comparison/", label: "Height" },
  { href: "/animal-size-comparison/", label: "Animals" },
  { href: "/compare/giraffe-vs-human/", label: "Comparisons" },
  { href: "/people/", label: "People" },
  { href: "/animals/", label: "Animal sizes" },
  { href: "/height-difference-calculator/", label: "Calculator" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-3">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="ScaleScope home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 20V9m6 11V4m6 16v-8m4 8V7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
          <span className="text-[17px] font-bold tracking-tight text-ink-900">ScaleScope</span>
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link href="/height-comparison/" className="btn btn-primary hidden md:inline-flex">
            Open the tool
          </Link>

          <details className="group relative lg:hidden">
            <summary className="btn btn-outline list-none [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="text-base leading-none">☰</span>
              <span className="sr-only sm:not-sr-only">Menu</span>
            </summary>
            <div className="absolute right-0 top-[calc(100%+6px)] w-60 rounded-xl border border-ink-200 bg-white p-1.5 shadow-xl">
              <nav aria-label="Mobile">
                {COMPACT.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="my-1 h-px bg-ink-200" />
                <Link href="/about/" className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100">
                  About
                </Link>
                <Link href="/contact/" className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100">
                  Contact
                </Link>
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
