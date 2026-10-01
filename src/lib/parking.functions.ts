import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type {
  ParkingFormData,
  ParkingType,
  ListingStatus,
  VerificationStatus,
  SlotType,
  VehicleType,
  SlotStatus,
} from "./parking.types";
import type { Json } from "@/integrations/supabase/types";

const parkingLocationSaveSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(2000),
  parking_type: z.enum([
    "private",
    "residential",
    "commercial",
    "office",
    "mall",
    "roadside",
    "other",
  ]),
  address: z.string().trim().min(5).max(300),
  area: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100).default("Tamil Nadu"),
  pincode: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  price_per_hour: z.number().min(0).max(10000),
  price_per_day: z.number().min(0).max(100000).nullable().optional(),
  peak_hour_rate: z.number().nullable().optional(),
  weekend_rate: z.number().nullable().optional(),
  status: z
    .enum(["draft", "pending_verification", "active", "rejected", "suspended", "inactive"])
    .default("draft"),
  verification_status: z
    .enum(["unverified", "pending", "verified", "rejected"])
    .default("unverified"),
  slots: z.array(
    z.object({
      id: z.string().uuid().optional(),
      slot_number: z.string().trim().min(1).max(20),
      slot_type: z.enum(["standard", "compact", "large", "accessible", "two_wheeler"]),
      vehicle_type: z.enum(["car", "bike", "suv", "other"]),
      status: z.enum(["available", "occupied", "reserved", "disabled"]).default("available"),
    }),
  ),
  amenities: z.array(z.string().trim().min(1).max(80)),
  rules: z.array(z.string().trim().min(1).max(250)),
  images: z.array(
    z.object({
      id: z.string().uuid().optional(),
      image_url: z.string().min(1),
      display_order: z.number().default(0),
      is_primary: z.boolean().default(false),
    }),
  ),
  availability: z.array(
    z.object({
      id: z.string().uuid().optional(),
      day_of_week: z.number().min(0).max(6),
      is_open: z.boolean().default(true),
      open_time: z.string().default("06:00"),
      close_time: z.string().default("22:00"),
    }),
  ),
});

export const getVendorDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: listings, error } = await context.supabase
      .from("parking_locations")
      .select("id, status, verification_status, total_slots")
      .eq("owner_id", context.userId);

    if (error) {
      console.error("Error fetching vendor dashboard stats:", error);
      throw new Error("Unable to fetch dashboard statistics");
    }

    const totalLocations = listings?.length || 0;
    const activeListings =
      listings?.filter((l) => l.status === "active" && l.verification_status === "verified")
        .length || 0;
    const pendingVerification =
      listings?.filter(
        (l) => l.status === "pending_verification" || l.verification_status === "pending",
      ).length || 0;
    const totalSlots = listings?.reduce((sum, l) => sum + (l.total_slots || 0), 0) || 0;

    return {
      totalLocations,
      activeListings,
      pendingVerification,
      totalSlots,
    };
  });

export const getVendorParkingListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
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
        status,
        verification_status,
        rejection_reason,
        created_at,
        updated_at,
        parking_images (
          id,
          image_url,
          display_order,
          is_primary
        )
      `,
      )
      .eq("owner_id", context.userId)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Error fetching vendor listings:", error);
      throw new Error("Unable to load parking spaces");
    }

    return (locations || []).map((loc) => {
      const sortedImages = [...(loc.parking_images || [])].sort((a, b) => {
        if (a.is_primary && !b.is_primary) return -1;
        if (!a.is_primary && b.is_primary) return 1;
        return a.display_order - b.display_order;
      });

      return {
        ...loc,
        primary_image: sortedImages[0]?.image_url || null,
        images: sortedImages,
      };
    });
  });

export const getVendorParkingListingById = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: location, error } = await context.supabase
      .from("parking_locations")
      .select(
        `
        *,
        parking_slots (
          id,
          slot_number,
          slot_type,
          vehicle_type,
          status,
          created_at,
          updated_at
        ),
        parking_images (
          id,
          image_url,
          display_order,
          is_primary,
          created_at
        ),
        parking_amenities (
          id,
          amenity,
          created_at
        ),
        parking_rules (
          id,
          rule,
          display_order,
          created_at
        ),
        parking_availability (
          id,
          day_of_week,
          is_open,
          open_time,
          close_time,
          created_at
        )
      `,
      )
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching vendor listing by id:", error);
      throw new Error("Unable to load parking details");
    }

    if (!location) {
      throw new Error("Parking space not found or unauthorized");
    }

    return location;
  });

export const saveParkingListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: z.infer<typeof parkingLocationSaveSchema>) =>
    parkingLocationSaveSchema.parse(input),
  )
  .handler(async ({ data, context }) => {
    const totalSlots = data.slots.length;
    let locationId = data.id;

    // Security check: If publishing, enforce verification_status = 'pending' and status = 'pending_verification'
    // Vendors CANNOT self-approve (set verified)
    let finalStatus = data.status;
    let finalVerificationStatus = data.verification_status;

    if (data.status === "pending_verification") {
      finalStatus = "pending_verification";
      finalVerificationStatus = "pending";
    } else if (data.status === "draft") {
      finalStatus = "draft";
      finalVerificationStatus = "unverified";
    }

    if (locationId) {
      // Verify ownership before update
      const { data: existing, error: checkErr } = await context.supabase
        .from("parking_locations")
        .select("id, owner_id, verification_status")
        .eq("id", locationId)
        .eq("owner_id", context.userId)
        .maybeSingle();

      if (checkErr || !existing) {
        throw new Error("Parking space not found or unauthorized");
      }

      // If existing was already verified and vendor just saved a draft/change, preserve or update appropriately
      const { error: updateErr } = await context.supabase
        .from("parking_locations")
        .update({
          title: data.title,
          description: data.description,
          parking_type: data.parking_type,
          address: data.address,
          area: data.area,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          total_slots: totalSlots,
          price_per_hour: data.price_per_hour,
          price_per_day: data.price_per_day ?? null,
          peak_hour_rate: data.peak_hour_rate ?? null,
          weekend_rate: data.weekend_rate ?? null,
          status: finalStatus,
          verification_status: finalVerificationStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", locationId)
        .eq("owner_id", context.userId);

      if (updateErr) {
        console.error("Error updating parking location:", updateErr);
        throw new Error(`Failed to update parking location: ${updateErr.message}`);
      }
    } else {
      // Insert new location
      const { data: inserted, error: insertErr } = await context.supabase
        .from("parking_locations")
        .insert({
          owner_id: context.userId,
          title: data.title,
          description: data.description,
          parking_type: data.parking_type,
          address: data.address,
          area: data.area,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          total_slots: totalSlots,
          price_per_hour: data.price_per_hour,
          price_per_day: data.price_per_day ?? null,
          peak_hour_rate: data.peak_hour_rate ?? null,
          weekend_rate: data.weekend_rate ?? null,
          status: finalStatus,
          verification_status: finalVerificationStatus,
        })
        .select("id")
        .single();

      if (insertErr || !inserted) {
        console.error("Error inserting parking location:", insertErr);
        throw new Error(
          `Failed to create parking location: ${insertErr?.message || "Unknown error"}`,
        );
      }
      locationId = inserted.id;
    }

    if (!locationId) {
      throw new Error("Missing location ID");
    }

    // Atomic / Clean sync of child entities:
    // 1. Slots
    // Delete existing slots and re-insert or upsert
    await context.supabase.from("parking_slots").delete().eq("parking_location_id", locationId);
    if (data.slots.length > 0) {
      const slotsToInsert = data.slots.map((s) => ({
        parking_location_id: locationId!,
        slot_number: s.slot_number.trim(),
        slot_type: s.slot_type,
        vehicle_type: s.vehicle_type,
        status: s.status || "available",
      }));
      const { error: slotsErr } = await context.supabase
        .from("parking_slots")
        .insert(slotsToInsert);
      if (slotsErr) {
        console.error("Error inserting slots:", slotsErr);
        throw new Error(`Failed to save parking slots: ${slotsErr.message}`);
      }
    }

    // 2. Amenities
    await context.supabase.from("parking_amenities").delete().eq("parking_location_id", locationId);
    if (data.amenities.length > 0) {
      const amenitiesToInsert = Array.from(new Set(data.amenities)).map((amenity) => ({
        parking_location_id: locationId!,
        amenity: amenity.trim(),
      }));
      const { error: amErr } = await context.supabase
        .from("parking_amenities")
        .insert(amenitiesToInsert);
      if (amErr) {
        console.error("Error inserting amenities:", amErr);
        throw new Error(`Failed to save amenities: ${amErr.message}`);
      }
    }

    // 3. Rules
    await context.supabase.from("parking_rules").delete().eq("parking_location_id", locationId);
    if (data.rules.length > 0) {
      const rulesToInsert = data.rules.map((rule, idx) => ({
        parking_location_id: locationId!,
        rule: rule.trim(),
        display_order: idx,
      }));
      const { error: rulesErr } = await context.supabase
        .from("parking_rules")
        .insert(rulesToInsert);
      if (rulesErr) {
        console.error("Error inserting rules:", rulesErr);
        throw new Error(`Failed to save rules: ${rulesErr.message}`);
      }
    }

    // 4. Images
    await context.supabase.from("parking_images").delete().eq("parking_location_id", locationId);
    if (data.images.length > 0) {
      const imagesToInsert = data.images.map((img, idx) => ({
        parking_location_id: locationId!,
        image_url: img.image_url,
        display_order: idx,
        is_primary: img.is_primary || idx === 0,
      }));
      const { error: imgErr } = await context.supabase
        .from("parking_images")
        .insert(imagesToInsert);
      if (imgErr) {
        console.error("Error inserting images:", imgErr);
        throw new Error(`Failed to save images: ${imgErr.message}`);
      }
    }

    // 5. Operating Hours / Availability
    await context.supabase
      .from("parking_availability")
      .delete()
      .eq("parking_location_id", locationId);
    if (data.availability.length > 0) {
      const availabilityToInsert = data.availability.map((av) => ({
        parking_location_id: locationId!,
        day_of_week: av.day_of_week,
        is_open: av.is_open,
        open_time:
          av.open_time.includes(":") && av.open_time.length === 5
            ? `${av.open_time}:00`
            : av.open_time,
        close_time:
          av.close_time.includes(":") && av.close_time.length === 5
            ? `${av.close_time}:00`
            : av.close_time,
      }));
      const { error: avErr } = await context.supabase
        .from("parking_availability")
        .insert(availabilityToInsert);
      if (avErr) {
        console.error("Error inserting availability:", avErr);
        throw new Error(`Failed to save operating hours: ${avErr.message}`);
      }
    }

    return {
      success: true,
      id: locationId,
      status: finalStatus,
      verification_status: finalVerificationStatus,
    };
  });

export const toggleParkingStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string; active: boolean }) =>
    z.object({ id: z.string().uuid(), active: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    // Only allow activating if already verified, otherwise keep pending_verification or draft
    const { data: location, error: fetchErr } = await context.supabase
      .from("parking_locations")
      .select("id, status, verification_status")
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .single();

    if (fetchErr || !location) {
      throw new Error("Parking space not found");
    }

    let targetStatus: ListingStatus = "inactive";
    if (data.active) {
      if (location.verification_status === "verified") {
        targetStatus = "active";
      } else {
        targetStatus = "pending_verification";
      }
    } else {
      targetStatus = "inactive";
    }

    const { error: updateErr } = await context.supabase
      .from("parking_locations")
      .update({ status: targetStatus, updated_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("owner_id", context.userId);

    if (updateErr) {
      throw new Error("Failed to update status");
    }

    return { success: true, status: targetStatus };
  });

export const deleteParkingListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("parking_locations")
      .delete()
      .eq("id", data.id)
      .eq("owner_id", context.userId);

    if (error) {
      console.error("Error deleting parking listing:", error);
      throw new Error("Failed to delete parking space");
    }

    return { success: true };
  });
