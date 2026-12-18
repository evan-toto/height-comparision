"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Category } from "@/types/content";
import { formatLength } from "@/lib/comparison/units";

export interface GridItem {
  slug: string;
  name: string;
  valueCm: number;
  /** Profile page, when the entry is curated and indexable. */
  href: string | null;
  /** Deep link that opens the tool with this entry preloaded. */
  compareHref: string;
  shape: string;
  category: Category;
  color: string;
  note?: string;
}

export function EntityGrid({
  items,
  unitLabel = "height",
  searchLabel = "Search by name",
}: {
  items: GridItem[];
  unitLabel?: string;
  searchLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "desc" | "asc">("name");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items.slice();
    if (sort === "desc") filtered.sort((a, b) => b.valueCm - a.valueCm);
    else if (sort === "asc") filtered.sort((a, b) => a.valueCm - b.valueCm);
    else filtered.sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [items, query, sort]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="min-w-[200px] flex-1">
          <label htmlFor="entity-filter" className="sr-only">{searchLabel}</label>
          <input
            id="entity-filter"
            type="search"
            className="field"
            placeholder={searchLabel}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
        </div>
        <select
          className="field w-auto"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          aria-label="Sort list"
        >
          <option value="name">Sort: A–Z</option>
          <option value="desc">Sort: largest first</option>
          <option value="asc">Sort: smallest first</option>
        </select>
        <p className="text-xs text-ink-400" aria-live="polite">
          {visible.length} of {items.length} shown
        </p>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((item) => (
          <li key={item.slug}>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 bg-white px-3 py-2.5">
              <div className="min-w-0">
                {item.href ? (
                  <Link href={item.href} className="block truncate text-sm font-semibold text-ink-800 hover:text-brand-600">
                    {item.name}
                  </Link>
                ) : (
                  <span className="block truncate text-sm font-medium text-ink-700">{item.name}</span>
                )}
                <p className="text-xs text-ink-400">
                  {formatLength(item.valueCm, "cm")} · {formatLength(item.valueCm, "ft")}
                </p>
              </div>
              {item.href ? (
                <Link
                  href={item.href}
                  className="shrink-0 text-xs font-semibold text-brand-600 hover:underline"
                  aria-label={`Open the ${item.name} profile`}
                >
                  View
                </Link>
              ) : (
                <Link
                  href={item.compareHref}
                  className="shrink-0 text-xs font-semibold text-brand-600 hover:underline"
                  aria-label={`Compare ${item.name} in the tool`}
                >
                  Compare
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 ? (
        <p className="mt-6 text-sm text-ink-500">
          No {unitLabel} entry matches “{query}”. Try a shorter search, or add a custom subject in the comparison tool.
        </p>
      ) : null}
    </div>
  );
}
