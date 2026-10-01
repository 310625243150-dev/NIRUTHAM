import { createFileRoute } from "@tanstack/react-router";
import { ProfileEditor } from "@/components/profile-editor";
export const Route = createFileRoute("/_authenticated/vendor/profile")({
  head: () => ({
    meta: [
      { title: "Vendor Profile — NIRUTHAM" },
      { name: "description", content: "Manage your NIRUTHAM vendor profile." },
      { property: "og:title", content: "Vendor Profile — NIRUTHAM" },
      { property: "og:description", content: "Manage your NIRUTHAM vendor profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ProfileEditor role="vendor" />,
});
