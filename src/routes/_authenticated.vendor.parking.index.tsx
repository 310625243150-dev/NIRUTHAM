import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/vendor/listing-card";
import { getVendorParkingListings } from "@/lib/parking.functions";
import type { VendorParkingListing } from "@/lib/parking.types";
import { CircleParking, Plus, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/vendor/parking/")({
  head: () => ({
    meta: [
      { title: "My Parking Spaces — NIRUTHAM" },
      { name: "description", content: "Manage your parking spaces and availability." },
      { property: "og:title", content: "My Parking Spaces — NIRUTHAM" },
      { property: "og:description", content: "Manage your parking spaces and availability." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VendorParkingListPage,
});

function VendorParkingListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: listings,
    isLoading,
    refetch,
  } = useQuery<VendorParkingListing[]>({
    queryKey: ["vendor-parking-listings"],
    queryFn: () => getVendorParkingListings(),
  });

  const handleRefresh = () => {
    refetch();
    queryClient.invalidateQueries({ queryKey: ["vendor-dashboard-stats"] });
  };

  return (
    <AppShell role="vendor" eyebrow="Your Inventory" title="My Parking Spaces">
      <div className="space-y-6">
        {/* Header with Title, Subtitle, and Primary CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">My Parking Spaces</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage your parking spaces and availability.
            </p>
          </div>

          <Button
            size="default"
            variant="hero"
            onClick={() => navigate({ to: "/vendor/parking/new" })}
            className="gap-2 shrink-0 shadow-sm cursor-pointer"
          >
            <Plus className="size-4" /> Add Parking
          </Button>
        </div>

        {/* Content Body */}
        {isLoading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="size-8 animate-spin text-primary" />
          </div>
        ) : listings && listings.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} onRefresh={handleRefresh} />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
              <CircleParking className="size-7" />
            </span>
            <h3 className="text-lg font-semibold text-foreground">No parking spaces listed yet</h3>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground leading-relaxed">
              Start by listing your first parking area. Configure your slots, set prices, and start
              earning.
            </p>
            <div className="mt-6">
              <Button
                variant="hero"
                onClick={() => navigate({ to: "/vendor/parking/new" })}
                className="gap-2"
              >
                <Plus className="size-4" /> Add Parking
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
