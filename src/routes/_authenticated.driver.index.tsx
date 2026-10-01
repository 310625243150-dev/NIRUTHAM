import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { WorkspacePage } from "@/components/workspace-page";
export const Route = createFileRoute("/_authenticated/driver/")({
  head: () => ({
    meta: [
      { title: "Driver Home — NIRUTHAM" },
      { name: "description", content: "Your NIRUTHAM driver home." },
      { property: "og:title", content: "Driver Home — NIRUTHAM" },
      { property: "og:description", content: "Your NIRUTHAM driver home." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <WorkspacePage
      role="driver"
      eyebrow="Driver workspace"
      title="Ready when you are"
      icon={MapPin}
      emptyTitle="Nearby parking is coming next"
      emptyDescription="Location search and live parking availability will appear here once the marketplace listings are launched."
    />
  ),
});
