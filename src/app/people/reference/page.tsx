import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.person.find((g) => g.slug === "reference")!;

export const metadata: Metadata = buildMetadata({
  title: "Reference Heights",
  description: "Average adult heights used as a baseline for comparisons.",
  path: "/people/reference",
});

export default function Page() {
  return (
    <CategoryLanding
      category="person"
      group={group}
      entities={getEntitiesBySubcategory("person", "reference")}
      siblings={CATEGORY_GROUPS.person}
    />
  );
}
