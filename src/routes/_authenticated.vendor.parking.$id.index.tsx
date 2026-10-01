import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { ListingDetailView } from "@/components/vendor/listing-detail-view";
import { getVendorParkingListingById } from "@/lib/parking.functions";
import type { VendorParkingListing } from "@/lib/parking.types";
import { Loader2, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/vendor/parking/$id/")({
  head: () => ({
    meta: [
      { title: "Parking Space Details — NIRUTHAM" },
      { name: "description", content: "View and manage parking space details." },
      { property: "og:title", content: "Parking Space Details — NIRUTHAM" },
      { property: "og:description", content: "View and manage parking space details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VendorParkingDetailPage,
});

function VendorParkingDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();

  const {
    data: location,
    isLoading,
    error,
    refetch,
  } = useQuery<VendorParkingListing>({
    queryKey: ["vendor-parking-detail", id],
    queryFn: () => getVendorParkingListingById({ data: { id } }),
  });

  return (
    <AppShell role="vendor" eyebrow="Inventory" title="Parking Details">
      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : error || !location ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <AlertCircle className="size-8 text-destructive mb-2" />
          <h3 className="font-semibold text-foreground">Parking Space Not Found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            {error instanceof Error
              ? error.message
              : "The requested parking space could not be found or you do not have permission to view it."}
          </p>
          <button
            type="button"
            onClick={() => navigate({ to: "/vendor/parking" })}
            className="mt-4 text-xs font-semibold text-primary hover:underline"
          >
            ← Return to My Parking Spaces
          </button>
        </div>
      ) : (
        <ListingDetailView location={location} onRefresh={refetch} />
      )}
    </AppShell>
  );
}
