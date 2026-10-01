import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// ─── Types ────────────────────────────────────────────────────────────────────

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed" | "expired";

export interface BookingRecord {
  id: string;
  driver_id: string;
  parking_location_id: string;
  parking_slot_id: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  price_per_hour: number;
  total_amount: number;
  status: BookingStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  parking_title: string;
  parking_area: string;
  parking_city: string;
  parking_address: string;
  slot_number: string;
  slot_type: string;
  vehicle_type: string;
}

export interface SlotAvailabilityResult {
  slot_id: string;
  slot_number: string;
  slot_type: string;
  vehicle_type: string;
  is_available: boolean;
}

// ─── Get slot availability for a time window ──────────────────────────────────

export const getSlotAvailability = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: { parkingLocationId: string; startTime: string; endTime: string }) =>
      z
        .object({
          parkingLocationId: z.string().uuid(),
          startTime: z.string().datetime({ offset: true }),
          endTime: z.string().datetime({ offset: true }),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("get_slot_availability", {
      _parking_location_id: data.parkingLocationId,
      _start_time: data.startTime,
      _end_time: data.endTime,
    });

    if (error) {
      console.error("get_slot_availability error:", error);
      throw new Error("Unable to check slot availability");
    }

    return (result || []) as SlotAvailabilityResult[];
  });

// ─── Create booking (delegates to atomic SECURITY DEFINER RPC) ────────────────

export const createBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      parkingLocationId: string;
      parkingSlotId: string;
      startTime: string;
      endTime: string;
    }) =>
      z
        .object({
          parkingLocationId: z.string().uuid(),
          parkingSlotId: z.string().uuid(),
          startTime: z.string().datetime({ offset: true }),
          endTime: z.string().datetime({ offset: true }),
        })
        .refine((d) => new Date(d.endTime) > new Date(d.startTime), {
          message: "End time must be after start time",
          path: ["endTime"],
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("create_booking", {
      _parking_location_id: data.parkingLocationId,
      _parking_slot_id: data.parkingSlotId,
      _start_time: data.startTime,
      _end_time: data.endTime,
    });

    if (error) {
      console.error("create_booking RPC error:", error);
      // Surface the DB exception message (it's already user-friendly)
      const msg = error.message || "Failed to create booking";
      throw new Error(msg);
    }

    return result as {
      id: string;
      driver_id: string;
      parking_location_id: string;
      parking_slot_id: string;
      start_time: string;
      end_time: string;
      duration_minutes: number;
      price_per_hour: number;
      total_amount: number;
      status: string;
    };
  });

// ─── Get my bookings (driver view) ────────────────────────────────────────────

export const getMyBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: bookings, error } = await context.supabase
      .from("bookings")
      .select(
        `
        id,
        driver_id,
        parking_location_id,
        parking_slot_id,
        start_time,
        end_time,
        duration_minutes,
        price_per_hour,
        total_amount,
        status,
        notes,
        created_at,
        updated_at,
        parking_locations (
          title,
          area,
          city,
          address
        ),
        parking_slots (
          slot_number,
          slot_type,
          vehicle_type
        )
      `,
      )
      .eq("driver_id", context.userId)
      .order("start_time", { ascending: false });

    if (error) {
      console.error("getMyBookings error:", error);
      throw new Error("Unable to load bookings");
    }

    return (bookings || []).map((b): BookingRecord => ({
      id: b.id,
      driver_id: b.driver_id,
      parking_location_id: b.parking_location_id,
      parking_slot_id: b.parking_slot_id,
      start_time: b.start_time,
      end_time: b.end_time,
      duration_minutes: b.duration_minutes,
      price_per_hour: Number(b.price_per_hour),
      total_amount: Number(b.total_amount),
      status: b.status as BookingStatus,
      notes: b.notes,
      created_at: b.created_at,
      updated_at: b.updated_at,
      parking_title: (b.parking_locations as { title: string } | null)?.title ?? "Unknown",
      parking_area: (b.parking_locations as { area: string } | null)?.area ?? "",
      parking_city: (b.parking_locations as { city: string } | null)?.city ?? "",
      parking_address: (b.parking_locations as { address: string } | null)?.address ?? "",
      slot_number: (b.parking_slots as { slot_number: string } | null)?.slot_number ?? "—",
      slot_type: (b.parking_slots as { slot_type: string } | null)?.slot_type ?? "",
      vehicle_type: (b.parking_slots as { vehicle_type: string } | null)?.vehicle_type ?? "",
    }));
  });

// ─── Get single booking by ID (driver view) ───────────────────────────────────

export const getBookingById = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: booking, error } = await context.supabase
      .from("bookings")
      .select(
        `
        id,
        driver_id,
        parking_location_id,
        parking_slot_id,
        start_time,
        end_time,
        duration_minutes,
        price_per_hour,
        total_amount,
        status,
        notes,
        created_at,
        updated_at,
        parking_locations (
          title,
          area,
          city,
          address,
          state,
          pincode
        ),
        parking_slots (
          slot_number,
          slot_type,
          vehicle_type
        )
      `,
      )
      .eq("id", data.id)
      .eq("driver_id", context.userId)
      .maybeSingle();

    if (error) {
      console.error("getBookingById error:", error);
      throw new Error("Unable to load booking");
    }

    if (!booking) {
      throw new Error("Booking not found");
    }

    const loc = booking.parking_locations as {
      title: string; area: string; city: string; address: string; state: string; pincode: string;
    } | null;
    const slot = booking.parking_slots as {
      slot_number: string; slot_type: string; vehicle_type: string;
    } | null;

    return {
      ...booking,
      price_per_hour: Number(booking.price_per_hour),
      total_amount: Number(booking.total_amount),
      status: booking.status as BookingStatus,
      parking_title:   loc?.title   ?? "Unknown",
      parking_area:    loc?.area    ?? "",
      parking_city:    loc?.city    ?? "",
      parking_address: loc?.address ?? "",
      parking_state:   loc?.state   ?? "",
      parking_pincode: loc?.pincode ?? "",
      slot_number:     slot?.slot_number  ?? "—",
      slot_type:       slot?.slot_type    ?? "",
      vehicle_type:    slot?.vehicle_type ?? "",
    };
  });

// ─── Cancel booking (delegates to SECURITY DEFINER RPC) ──────────────────────

export const cancelBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("cancel_booking", {
      _booking_id: data.id,
    });

    if (error) {
      console.error("cancel_booking RPC error:", error);
      throw new Error(error.message || "Failed to cancel booking");
    }

    return result as { id: string; status: string };
  });

// ─── Vendor: get bookings for their locations ─────────────────────────────────

export const getVendorBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // RLS "Drivers can read own bookings" policy also grants vendor read access
    // when parking_location.owner_id = auth.uid()
    const { data: bookings, error } = await context.supabase
      .from("bookings")
      .select(
        `
        id,
        driver_id,
        parking_location_id,
        parking_slot_id,
        start_time,
        end_time,
        duration_minutes,
        price_per_hour,
        total_amount,
        status,
        created_at,
        updated_at,
        parking_locations!inner (
          id,
          title,
          area,
          city,
          owner_id
        ),
        parking_slots (
          slot_number,
          slot_type,
          vehicle_type
        )
      `,
      )
      // Filter server-side to only return bookings for locations this vendor owns
      .order("start_time", { ascending: false });

    if (error) {
      console.error("getVendorBookings error:", error);
      throw new Error("Unable to load bookings");
    }

    // Additional server-side filter: only locations owned by this vendor
    const vendorId = context.userId;
    const filtered = (bookings || []).filter((b) => {
      const loc = b.parking_locations as { owner_id: string } | null;
      return loc?.owner_id === vendorId;
    });

    return filtered.map((b) => {
      const loc = b.parking_locations as {
        id: string; title: string; area: string; city: string; owner_id: string;
      } | null;
      const slot = b.parking_slots as {
        slot_number: string; slot_type: string; vehicle_type: string;
      } | null;

      return {
        id: b.id,
        driver_id: b.driver_id,
        parking_location_id: b.parking_location_id,
        parking_slot_id: b.parking_slot_id,
        start_time: b.start_time,
        end_time: b.end_time,
        duration_minutes: b.duration_minutes,
        price_per_hour: Number(b.price_per_hour),
        total_amount: Number(b.total_amount),
        status: b.status as BookingStatus,
        created_at: b.created_at,
        updated_at: b.updated_at,
        parking_title: loc?.title ?? "Unknown",
        parking_area:  loc?.area  ?? "",
        parking_city:  loc?.city  ?? "",
        slot_number:   slot?.slot_number  ?? "—",
        slot_type:     slot?.slot_type    ?? "",
        vehicle_type:  slot?.vehicle_type ?? "",
        // Drivers are identified by their UUID prefix only (privacy)
        driver_ref: b.driver_id.slice(0, 8).toUpperCase(),
      };
    });
  });
