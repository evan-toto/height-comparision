import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.animal.find((g) => g.slug === "reptiles")!;

export const metadata: Metadata = buildMetadata({
  title: "Reptile Sizes",
  description: "Total lengths of crocodiles, large lizards and constrictor snakes.",
  path: "/animals/reptiles",
});

export default function Page() {
  return (
    <CategoryLanding
      category="animal"
      group={group}
      entities={getEntitiesBySubcategory("animal", "reptiles")}
      siblings={CATEGORY_GROUPS.animal}
    />
  );
}
