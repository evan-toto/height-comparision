import type { Metadata } from "next";
import { CategoryLanding } from "@/components/pages/CategoryLanding";
import { CATEGORY_GROUPS, getEntitiesBySubcategory } from "@/lib/data/repository";
import { buildMetadata } from "@/lib/seo/site";

const group = CATEGORY_GROUPS.person.find((g) => g.slug === "singers")!;

export const metadata: Metadata = buildMetadata({
  title: "Singer Heights",
  description: "Heights of pop, rock and R&B performers, with the numbers behind the stage presence.",
  path: "/people/singers",
});

export default function Page() {
  return (
    <CategoryLanding
      category="person"
      group={group}
      entities={getEntitiesBySubcategory("person", "singers")}
      siblings={CATEGORY_GROUPS.person}
    />
  );
}
