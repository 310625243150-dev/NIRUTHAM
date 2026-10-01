import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// ─── Public-facing types (no internal/admin fields exposed) ───────────────────

export interface DriverParkingCard {
  id: string;
  title: string;
  description: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  parking_type: string;
  total_slots: number;
  available_slots: number; // derived from slots with status='available'
  price_per_hour: number;
  price_per_day: number | null;
  peak_hour_rate: number | null;
  weekend_rate: number | null;
  primary_image: string | null;
  amenities: string[];
  created_at: string;
}

export interface DriverParkingDetail extends DriverParkingCard {
  latitude: number | null;
  longitude: number | null;
  images: Array<{
    id: string;
    image_url: string;
    display_order: number;
    is_primary: boolean;
  }>;
  slots: Array<{
    id: string;
    slot_number: string;
    slot_type: string;
    vehicle_type: string;
    status: string;
  }>;
  rules: Array<{ id: string; rule: string; display_order: number }>;
  availability: Array<{
    id: string;
    day_of_week: number;
    is_open: boolean;
    open_time: string;
    close_time: string;
  }>;
}

// ─── Fetch all approved public listings ───────────────────────────────────────

export const getPublicParkingListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Existing RLS SELECT policy already enforces:
    //   status = 'active' AND verification_status = 'verified'
    // for non-owner, non-admin users.
    const { data: locations, error } = await context.supabase
      .from("parking_locations")
      .select(
        `
        id,
        title,
        description,
        address,
        area,
        city,
        state,
        pincode,
        parking_type,
        total_slots,
        price_per_hour,
        price_per_day,
        peak_hour_rate,
        weekend_rate,
        created_at,
        parking_images (
          id,
          image_url,
          display_order,
          is_primary
        ),
        parking_amenities (
          id,
          amenity
        ),
        parking_slots (
          id,
          status
        )
      `,
      )
      .eq("status", "active")
      .eq("verification_status", "verified")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching public parking listings:", error);
      throw new Error("Unable to load parking listings");
    }

    return (locations || []).map((loc): DriverParkingCard => {
      // Sort images: primary first, then by display_order
      const sortedImages = [...(loc.parking_images || [])].sort((a, b) => {
        if (a.is_primary && !b.is_primary) return -1;
        if (!a.is_primary && b.is_primary) return 1;
        return a.display_order - b.display_order;
      });

      const availableSlots = (loc.parking_slots || []).filter(
        (s) => s.status === "available",
      ).length;

      return {
        id: loc.id,
        title: loc.title,
        description: loc.description,
        address: loc.address,
        area: loc.area,
        city: loc.city,
        state: loc.state,
        pincode: loc.pincode,
        parking_type: loc.parking_type,
        total_slots: loc.total_slots,
        available_slots: availableSlots,
        price_per_hour: loc.price_per_hour,
        price_per_day: loc.price_per_day,
        peak_hour_rate: loc.peak_hour_rate,
        weekend_rate: loc.weekend_rate,
        primary_image: sortedImages[0]?.image_url ?? null,
        amenities: (loc.parking_amenities || []).map((a) => a.amenity),
        created_at: loc.created_at,
      };
    });
  });

// ─── Fetch single listing detail for driver ───────────────────────────────────

export const getPublicParkingListingById = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: location, error } = await context.supabase
      .from("parking_locations")
      .select(
        `
        id,
        title,
        description,
        address,
        area,
        city,
        state,
        pincode,
        latitude,
        longitude,
        parking_type,
        total_slots,
        price_per_hour,
        price_per_day,
        peak_hour_rate,
        weekend_rate,
        created_at,
        parking_images (
          id,
          image_url,
          display_order,
          is_primary
        ),
        parking_amenities (
          id,
          amenity
        ),
        parking_slots (
          id,
          slot_number,
          slot_type,
          vehicle_type,
          status
        ),
        parking_rules (
          id,
          rule,
          display_order
        ),
        parking_availability (
          id,
          day_of_week,
          is_open,
          open_time,
          close_time
        )
      `,
      )
      .eq("id", data.id)
      .eq("status", "active")
      .eq("verification_status", "verified")
      .maybeSingle();

    if (error) {
      console.error("Error fetching parking detail:", error);
      throw new Error("Unable to load parking details");
    }

    if (!location) {
      throw new Error("Parking space not found or not yet verified");
    }

    const sortedImages = [...(location.parking_images || [])].sort((a, b) => {
      if (a.is_primary && !b.is_primary) return -1;
      if (!a.is_primary && b.is_primary) return 1;
      return a.display_order - b.display_order;
    });

    const availableSlots = (location.parking_slots || []).filter(
      (s) => s.status === "available",
    ).length;

    return {
      id: location.id,
      title: location.title,
      description: location.description,
      address: location.address,
      area: location.area,
      city: location.city,
      state: location.state,
      pincode: location.pincode,
      latitude: location.latitude,
      longitude: location.longitude,
      parking_type: location.parking_type,
      total_slots: location.total_slots,
      available_slots: availableSlots,
      price_per_hour: location.price_per_hour,
      price_per_day: location.price_per_day,
      peak_hour_rate: location.peak_hour_rate,
      weekend_rate: location.weekend_rate,
      primary_image: sortedImages[0]?.image_url ?? null,
      amenities: (location.parking_amenities || []).map((a) => a.amenity),
      created_at: location.created_at,
      images: sortedImages,
      slots: (location.parking_slots || []),
      rules: [...(location.parking_rules || [])].sort(
        (a, b) => a.display_order - b.display_order,
      ),
      availability: (location.parking_availability || []),
    } satisfies DriverParkingDetail;
  });
