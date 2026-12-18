import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.person.find((g) => g.slug === "athletes")!;

export const metadata: Metadata = buildMetadata({
  title: "Athlete Heights",
  description: "Heights of basketball, football, tennis and track athletes, where height is part of the job description.",
  path: "/people/athletes",
});

export default function Page() {
  return (
    <CategoryLanding
      category="person"
      group={group}
      entities={getEntitiesBySubcategory("person", "athletes")}
      siblings={CATEGORY_GROUPS.person}
    />
  );
}
