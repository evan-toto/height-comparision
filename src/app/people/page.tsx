import type { Metadata } from "next";
import Link from "next/link";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { ENTITIES, getEntitiesByCategory, CATEGORY_GROUPS } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

export const metadata: Metadata = buildMetadata({
  title: "People's Heights — Actors, Singers and Athletes",
  description:
    "Reported heights of actors, singers and athletes in centimetres and feet and inches, with the source behind each figure.",
  path: "/people",
});

export default function PeopleIndexPage() {
  const entities = getEntitiesByCategory("person");
  const groups = CATEGORY_GROUPS.person;
  return (
    <CategoryLanding
      category="person"
      entities={entities}
      siblings={groups}
    >
      <section className="container-page pb-8">
        <h2 className="text-lg font-bold text-ink-900">Browse by group</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group) => {
            const count = entities.filter((e) => e.subcategory === group.slug).length;
            return (
              <Link key={group.slug} href={`/people/${group.slug}/`} className="card p-4 hover:border-brand-300">
                <p className="text-sm font-bold text-ink-900">{group.title}</p>
                <p className="mt-1 text-xs text-ink-400">{count} entries</p>
              </Link>
            );
          })}
        </div>
      </section>
    </CategoryLanding>
  );
}
