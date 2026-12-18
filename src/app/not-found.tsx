import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950">Page not found</h1>
      <p className="mt-3 max-w-md text-sm text-ink-600">
        This page has moved or never existed. The comparison tools and the browse lists are the fastest
        way back.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/height-comparison/" className="btn btn-primary">Height comparison</Link>
        <Link href="/animal-size-comparison/" className="btn btn-outline">Animal sizes</Link>
        <Link href="/" className="btn btn-ghost">Home</Link>
      </div>
    </div>
  );
}
