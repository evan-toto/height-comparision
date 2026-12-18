import Link from "next/link";
import type { Category, CategoryGroup, Dimension, Entity } from "@/types/content";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { EntityGrid, type GridItem } from "@/components/pages/EntityGrid";
import { JsonLd, collectionJsonLd } from "@/lib/seo/jsonld";
import { absoluteUrl } from "@/lib/seo/site";
import { DIMENSIONS } from "@/lib/comparison/dimensions";
import { getValueCm, hasProfile } from "@/lib/data/repository";

const BASE: Record<Category, string> = {
  person: "/people",
  animal: "/animals",
  dinosaur: "/dinosaurs",
};

const COLOR: Record<Category, string> = {
  person: "#1d4ed8",
  animal: "#0f766e",
  dinosaur: "#b45309",
};

function primaryDimension(entity: Entity): Dimension {
  const order: Dimension[] = ["height", "shoulder_height", "body_length", "total_length", "wingspan", "weight"];
  for (const dim of order) {
    if (getValueCm(entity, dim) !== undefined) return dim;
  }
  return "height";
}

export function toGridItems(entities: Entity[]): GridItem[] {
  return entities.map((entity) => {
    const dimension = primaryDimension(entity);
    const tool = entity.category === "person" ? "/height-comparison/" : "/animal-size-comparison/";
    return {
      slug: entity.slug,
      name: entity.name,
      valueCm: getValueCm(entity, dimension) ?? 0,
      href: hasProfile(entity) ? `${BASE[entity.category]}/${entity.slug}/` : null,
      compareHref: `${tool}?add=${entity.slug}&dim=${dimension}`,
      shape: entity.silhouette,
      category: entity.category,
      color: COLOR[entity.category],
      note: DIMENSIONS[dimension].shortLabel,
    };
  });
}

export function CategoryLanding({
  category,
  group,
  entities,
  siblings,
  children,
}: {
  category: Category;
  group?: CategoryGroup;
  entities: Entity[];
  siblings: CategoryGroup[];
  children?: React.ReactNode;
}) {
  const base = BASE[category];
  const title = group ? group.heading : category === "person" ? "People's Heights" : category === "animal" ? "Animal Sizes" : "Dinosaur Sizes";
  const description = group
    ? group.description
    : category === "person"
      ? "Reported heights of actors, singers and athletes, each converted to centimetres and feet and inches."
      : category === "animal"
        ? "Shoulder heights, body lengths and wingspans of mammals, marine animals, birds and reptiles."
        : "Estimated lengths, heights and masses of famous dinosaurs, with the uncertainty stated.";
  const intro = group ? group.intro : "";

  const path = group ? `${base}/${group.slug}` : base;
  const items = toGridItems(entities);

  return (
    <>
      <div className="container-page pt-6">
        <Breadcrumbs
          items={
            group
              ? [{ href: `${base}/`, label: base === "/people" ? "People" : base === "/animals" ? "Animals" : "Dinosaurs" },
                 { href: `${base}/${group.slug}/`, label: group.title }]
              : [{ href: `${base}/`, label: base === "/people" ? "People" : base === "/animals" ? "Animals" : "Dinosaurs" }]
          }
        />
      </div>

      <section className="container-page pb-8">
        <p className="eyebrow">{group ? group.title : category === "person" ? "People" : category === "animal" ? "Animals" : "Dinosaurs"}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-600">{description}</p>
        {intro ? (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-500">{intro}</p>
        ) : null}
      </section>

      {siblings.length > 1 ? (
        <section className="container-page pb-8">
          <nav aria-label="Categories" className="flex flex-wrap gap-2">
            {siblings.map((sibling) => {
              const active = group?.slug === sibling.slug;
              return (
                <Link
                  key={sibling.slug}
                  href={`${base}/${sibling.slug}/`}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"
                  }`}
                >
                  {sibling.title}
                </Link>
              );
            })}
            <Link
              href={`${base}/`}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                !group ? "border-brand-600 bg-brand-600 text-white" : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"
              }`}
            >
              All
            </Link>
          </nav>
        </section>
      ) : null}

      <section className="container-page">
        <EntityGrid
          items={items}
          unitLabel="entry"
          searchLabel={`Search ${entities.length} entries by name`}
        />
        <p className="mt-4 text-xs text-ink-500">
          <strong className="font-semibold text-ink-700">View</strong> opens a sourced profile page.{" "}
          <strong className="font-semibold text-ink-700">Compare</strong> opens the tool with that entry
          already on the canvas.
        </p>
      </section>

      {children}

      <section className="container-page py-12">
        <div className="card p-6">
          <h2 className="text-lg font-bold text-ink-900">Compare these directly</h2>
          <p className="mt-1.5 text-sm text-ink-600">
            Open the tool with an empty canvas and search any entry above, or start from a featured comparison.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={category === "person" ? "/height-comparison/" : "/animal-size-comparison/"}
              className="btn btn-primary"
            >
              Open the comparison tool
            </Link>
            <Link href="/compare/giraffe-vs-human/" className="btn btn-outline">
              Featured comparisons
            </Link>
          </div>
        </div>
      </section>

      <JsonLd
        data={collectionJsonLd({
          name: title,
          description,
          path,
          items: items
            .filter((item) => item.href)
            .map((item) => ({ name: item.name, url: absoluteUrl(item.href as string) })),
        })}
      />
    </>
  );
}
