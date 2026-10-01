import { createFileRoute } from "@tanstack/react-router";
import { ProfileEditor } from "@/components/profile-editor";
export const Route = createFileRoute("/_authenticated/driver/profile")({
  head: () => ({
    meta: [
      { title: "Driver Profile — NIRUTHAM" },
      { name: "description", content: "Manage your NIRUTHAM driver profile." },
      { property: "og:title", content: "Driver Profile — NIRUTHAM" },
      { property: "og:description", content: "Manage your NIRUTHAM driver profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ProfileEditor role="driver" />,
});
