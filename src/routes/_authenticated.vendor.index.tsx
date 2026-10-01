import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { DashboardOverview } from "@/components/vendor/dashboard-overview";
import { getVendorDashboardStats, getVendorParkingListings } from "@/lib/parking.functions";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/vendor/")({
  head: () => ({
    meta: [
      { title: "Vendor Dashboard — NIRUTHAM" },
      { name: "description", content: "Manage your parking business on NIRUTHAM." },
      { property: "og:title", content: "Vendor Dashboard — NIRUTHAM" },
      { property: "og:description", content: "Manage your parking business on NIRUTHAM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VendorDashboardPage,
});

function VendorDashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["vendor-dashboard-stats"],
    queryFn: () => getVendorDashboardStats(),
  });

  const { data: listings, isLoading: listingsLoading } = useQuery({
    queryKey: ["vendor-parking-listings"],
    queryFn: () => getVendorParkingListings(),
  });

  const isLoading = statsLoading || listingsLoading;

  return (
    <AppShell role="vendor" eyebrow="Owner Workspace" title="Business Overview">
      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : (
        <DashboardOverview
          stats={
            stats || {
              totalLocations: listings?.length || 0,
              activeListings: listings?.filter((l) => l.status === "active").length || 0,
              pendingVerification:
                listings?.filter((l) => l.status === "pending_verification").length || 0,
              totalSlots: listings?.reduce((sum, l) => sum + (l.total_slots || 0), 0) || 0,
            }
          }
          recentListings={listings || []}
        />
      )}
    </AppShell>
  );
}
