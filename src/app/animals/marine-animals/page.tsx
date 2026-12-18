import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.animal.find((g) => g.slug === "marine-animals")!;

export const metadata: Metadata = buildMetadata({
  title: "Marine Animal Sizes",
  description: "Body lengths and wingspans of whales, sharks, dolphins and sea turtles.",
  path: "/animals/marine-animals",
});

export default function Page() {
  return (
    <CategoryLanding
      category="animal"
      group={group}
      entities={getEntitiesBySubcategory("animal", "marine-animals")}
      siblings={CATEGORY_GROUPS.animal}
    />
  );
}
