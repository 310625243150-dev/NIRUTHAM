import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { ParkingWizard } from "@/components/vendor/parking-wizard/parking-wizard";

export const Route = createFileRoute("/_authenticated/vendor/parking/new")({
  head: () => ({
    meta: [
      { title: "Add Parking Space — NIRUTHAM" },
      { name: "description", content: "List a new parking space on NIRUTHAM." },
      { property: "og:title", content: "Add Parking Space — NIRUTHAM" },
      { property: "og:description", content: "List a new parking space on NIRUTHAM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AddParkingPage,
});

function AddParkingPage() {
  return (
    <AppShell role="vendor" eyebrow="Listing Creation" title="Add Parking Space">
      <ParkingWizard />
    </AppShell>
  );
}
