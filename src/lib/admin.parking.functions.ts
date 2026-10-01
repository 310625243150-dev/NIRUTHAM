import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminParkingListing {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  parking_type: string;
  total_slots: number;
  price_per_hour: number;
  price_per_day: number | null;
  status: string;
  verification_status: string;
  rejection_reason: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
  // Vendor info (joined from profiles)
  vendor_name: string | null;
  vendor_email: string | null;
  // Primary image
  primary_image: string | null;
  parking_images?: Array<{
    id: string;
    image_url: string;
    display_order: number;
    is_primary: boolean;
    created_at?: string;
  }>;
  parking_slots?: Array<{
    id: string;
    slot_number: string;
    slot_type: string;
    vehicle_type: string;
    status: string;
    created_at?: string;
    updated_at?: string;
  }>;
  parking_amenities?: Array<{ id: string; amenity: string; created_at?: string }>;
  parking_rules?: Array<{ id: string; rule: string; display_order: number; created_at?: string }>;
  parking_availability?: Array<{
    id: string;
    day_of_week: number;
    is_open: boolean;
    open_time: string;
    close_time: string;
    created_at?: string;
  }>;
}

export interface AdminParkingStats {
  pending: number;
  active: number;
  rejected: number;
  total: number;
}

// ─── Server Functions ─────────────────────────────────────────────────────────

/** Dashboard summary counts — uses SECURITY DEFINER RPC that validates admin. */
export const getAdminParkingStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_admin_parking_stats");
    if (error) {
      console.error("Error fetching admin parking stats:", error);
      throw new Error("Unable to load statistics");
    }
    return data as AdminParkingStats;
  });

/** List all parking listings for the admin queue with optional filter. */
export const getAdminParkingListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: { filter?: "pending" | "active" | "rejected" | "all" }) =>
      z
        .object({
          filter: z.enum(["pending", "active", "rejected", "all"]).default("pending"),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    // Server-side admin check (in addition to DB-level RLS)
    const { data: roleRow, error: roleErr } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (roleErr || roleRow?.role !== "admin") {
      throw new Error("Unauthorized: admin role required");
    }

    let query = context.supabase
      .from("parking_locations")
      .select(
        `
        id,
        owner_id,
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
        submitted_at,
        reviewed_at,
        reviewed_by,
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
      .order("submitted_at", { ascending: true, nullsFirst: false });

    // Apply filter
    if (data.filter === "pending") {
      query = query
        .eq("status", "pending_verification")
        .eq("verification_status", "pending");
    } else if (data.filter === "active") {
      query = query.eq("status", "active").eq("verification_status", "verified");
    } else if (data.filter === "rejected") {
      query = query.eq("verification_status", "rejected");
    }
    // 'all' → no extra filter

    const { data: locations, error } = await query;

    if (error) {
      console.error("Error fetching admin listings:", error);
      throw new Error("Unable to load parking listings");
    }

    // Fetch vendor info via profiles (separate query to avoid complex joins)
    const ownerIds = [...new Set((locations || []).map((l) => l.owner_id))];
    let profileMap: Record<string, { full_name: string | null; email?: string | null }> = {};

    if (ownerIds.length > 0) {
      const { data: profiles } = await context.supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", ownerIds);

      (profiles || []).forEach((p) => {
        profileMap[p.user_id] = { full_name: p.full_name };
      });
    }

    return (locations || []).map((loc) => {
      const sortedImages = [...((loc.parking_images as typeof loc.parking_images) || [])].sort(
        (a, b) => {
          if (a.is_primary && !b.is_primary) return -1;
          if (!a.is_primary && b.is_primary) return 1;
          return a.display_order - b.display_order;
        },
      );

      return {
        ...loc,
        vendor_name: profileMap[loc.owner_id]?.full_name ?? null,
        vendor_email: null, // email not in profiles table; will be shown as vendor ID
        primary_image: sortedImages[0]?.image_url ?? null,
        parking_images: sortedImages,
      } as AdminParkingListing;
    });
  });

/** Full listing detail for the admin review page. */
export const getAdminParkingListingById = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    // Server-side admin check
    const { data: roleRow, error: roleErr } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (roleErr || roleRow?.role !== "admin") {
      throw new Error("Unauthorized: admin role required");
    }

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
      .maybeSingle();

    if (error) {
      console.error("Error fetching admin listing by id:", error);
      throw new Error("Unable to load listing details");
    }

    if (!location) {
      throw new Error("Listing not found");
    }

    // Fetch vendor profile
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("full_name, phone, city, avatar_url")
      .eq("user_id", location.owner_id)
      .maybeSingle();

    const sortedImages = [...((location.parking_images as typeof location.parking_images) || [])].sort(
      (a, b) => {
        if (a.is_primary && !b.is_primary) return -1;
        if (!a.is_primary && b.is_primary) return 1;
        return a.display_order - b.display_order;
      },
    );

    return {
      ...location,
      parking_images: sortedImages,
      vendor_name: profile?.full_name ?? null,
      vendor_email: null,
      vendor_phone: profile?.phone ?? null,
      vendor_city: profile?.city ?? null,
      vendor_avatar_url: profile?.avatar_url ?? null,
      primary_image: sortedImages[0]?.image_url ?? null,
    };
  });

/** Approve or reject a parking listing — delegates to SECURITY DEFINER RPC. */
export const adminVerifyParking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: { listingId: string; action: "approve" | "reject"; rejectionReason?: string }) =>
      z
        .object({
          listingId: z.string().uuid(),
          action: z.enum(["approve", "reject"]),
          rejectionReason: z.string().trim().min(1).max(1000).optional(),
        })
        .refine(
          (d) => d.action === "approve" || (d.rejectionReason && d.rejectionReason.trim().length > 0),
          { message: "A rejection reason is required", path: ["rejectionReason"] },
        )
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    // Delegate to the DB RPC — it performs all security checks server-side
    const { data: result, error } = await context.supabase.rpc(
      "admin_verify_parking_listing",
      {
        _listing_id: data.listingId,
        _action: data.action,
        _rejection_reason: data.rejectionReason ?? null,
      },
    );

    if (error) {
      console.error("Error verifying parking listing:", error);
      // Surface the DB exception message (it's already user-friendly)
      throw new Error(error.message || "Failed to update listing");
    }

    return result as {
      id: string;
      status: string;
      verification_status: string;
      reviewed_by: string;
      reviewed_at: string;
    };
  });
