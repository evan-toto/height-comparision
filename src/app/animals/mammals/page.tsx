import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.animal.find((g) => g.slug === "mammals")!;

export const metadata: Metadata = buildMetadata({
  title: "Mammal Sizes",
  description: "Shoulder heights and body lengths of land mammals, from domestic cats to African elephants.",
  path: "/animals/mammals",
});

export default function Page() {
  return (
    <CategoryLanding
      category="animal"
      group={group}
      entities={getEntitiesBySubcategory("animal", "mammals")}
      siblings={CATEGORY_GROUPS.animal}
    />
  );
}
