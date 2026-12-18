import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.person.find((g) => g.slug === "actors")!;

export const metadata: Metadata = buildMetadata({
  title: "Actor Heights",
  description: "Reported heights of well-known film and television actors, in centimetres and feet and inches.",
  path: "/people/actors",
});

export default function Page() {
  return (
    <CategoryLanding
      category="person"
      group={group}
      entities={getEntitiesBySubcategory("person", "actors")}
      siblings={CATEGORY_GROUPS.person}
    />
  );
}
