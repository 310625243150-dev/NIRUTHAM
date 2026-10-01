import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { ParkingWizard } from "@/components/vendor/parking-wizard/parking-wizard";
import { getVendorParkingListingById } from "@/lib/parking.functions";
import type { ParkingFormData, VendorParkingListing } from "@/lib/parking.types";
import { Loader2, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/vendor/parking/$id/edit")({
  head: () => ({
    meta: [
      { title: "Edit Parking Space — NIRUTHAM" },
      { name: "description", content: "Edit your parking space details on NIRUTHAM." },
      { property: "og:title", content: "Edit Parking Space — NIRUTHAM" },
      { property: "og:description", content: "Edit your parking space details on NIRUTHAM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditParkingPage,
});

function EditParkingPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();

  const {
    data: location,
    isLoading,
    error,
  } = useQuery<VendorParkingListing>({
    queryKey: ["vendor-parking-detail", id],
    queryFn: () => getVendorParkingListingById({ data: { id } }),
  });

  if (isLoading) {
    return (
      <AppShell role="vendor" eyebrow="Editing" title="Edit Parking Space">
        <div className="flex min-h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      </AppShell>
    );
  }

  if (error || !location) {
    return (
      <AppShell role="vendor" eyebrow="Editing" title="Edit Parking Space">
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <AlertCircle className="size-8 text-destructive mb-2" />
          <h3 className="font-semibold text-foreground">Parking Space Not Found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            {error instanceof Error
              ? error.message
              : "The requested parking space could not be found or you do not have permission to edit it."}
          </p>
          <button
            type="button"
            onClick={() => navigate({ to: "/vendor/parking" })}
            className="mt-4 text-xs font-semibold text-primary hover:underline"
          >
            ← Return to My Parking Spaces
          </button>
        </div>
      </AppShell>
    );
  }

  // Format initialData for wizard
  const initialFormData: Partial<ParkingFormData> = {
    id: location.id,
    title: location.title,
    description: location.description,
    parking_type: location.parking_type,
    address: location.address,
    area: location.area,
    city: location.city,
    state: location.state,
    pincode: location.pincode,
    latitude: location.latitude,
    longitude: location.longitude,
    price_per_hour: location.price_per_hour,
    price_per_day: location.price_per_day,
    peak_hour_rate: location.peak_hour_rate,
    weekend_rate: location.weekend_rate,
    status: location.status,
    verification_status: location.verification_status,
    slots: (location.parking_slots || []).map((s) => ({
      id: s.id,
      slot_number: s.slot_number,
      slot_type: s.slot_type,
      vehicle_type: s.vehicle_type,
      status: s.status,
    })),
    amenities: (location.parking_amenities || []).map((a) => a.amenity),
    rules: (location.parking_rules || []).map((r) => r.rule),
    images: (location.parking_images || []).map((img) => ({
      id: img.id,
      image_url: img.image_url,
      display_order: img.display_order,
      is_primary: img.is_primary,
    })),
    availability: (location.parking_availability || []).map((av) => ({
      id: av.id,
      day_of_week: av.day_of_week,
      is_open: av.is_open,
      open_time: av.open_time,
      close_time: av.close_time,
    })),
  };

  return (
    <AppShell role="vendor" eyebrow="Editing" title="Edit Parking Space">
      <ParkingWizard initialData={initialFormData} isEditing={true} />
    </AppShell>
  );
}
