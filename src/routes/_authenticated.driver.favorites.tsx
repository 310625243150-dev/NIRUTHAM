import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { WorkspacePage } from "@/components/workspace-page";
export const Route = createFileRoute("/_authenticated/driver/favorites")({
  head: () => ({
    meta: [
      { title: "Favorites — NIRUTHAM" },
      { name: "description", content: "Your saved NIRUTHAM parking spaces." },
      { property: "og:title", content: "Favorites — NIRUTHAM" },
      { property: "og:description", content: "Your saved NIRUTHAM parking spaces." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <WorkspacePage
      role="driver"
      eyebrow="Saved places"
      title="Favorites"
      icon={Heart}
      emptyTitle="Nothing saved yet"
      emptyDescription="Parking spaces you want to return to will stay easy to reach here."
    />
  ),
});
