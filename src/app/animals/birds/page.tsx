import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.animal.find((g) => g.slug === "birds")!;

export const metadata: Metadata = buildMetadata({
  title: "Bird Sizes",
  description: "Standing heights and wingspans of the largest living birds.",
  path: "/animals/birds",
});

export default function Page() {
  return (
    <CategoryLanding
      category="animal"
      group={group}
      entities={getEntitiesBySubcategory("animal", "birds")}
      siblings={CATEGORY_GROUPS.animal}
    />
  );
}
