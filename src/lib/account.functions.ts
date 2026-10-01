import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";

const roleSchema = z.enum(["driver", "vendor", "admin"]);
const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24).nullable(),
  city: z.string().trim().min(2).max(100).nullable(),
  avatarUrl: z.string().max(500).nullable(),
  preferences: z.object({
    vehicleType: z.enum(["car", "motorcycle", "other"]).default("car"),
    searchRadiusKm: z.number().int().min(1).max(50).default(5),
  }),
});

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileResult, roleResult] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("full_name, phone, avatar_url, city, preferences, onboarding_completed")
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", context.userId)
        .maybeSingle(),
    ]);
    if (profileResult.error || roleResult.error)
      throw new Error("Your account could not be loaded.");
    return { profile: profileResult.data, role: roleResult.data?.role ?? null };
  });

export const requireRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ role: roleSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: role, error } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Your access could not be verified.");
    return { authorized: role?.role === data.role, actualRole: role?.role ?? null };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({
        full_name: data.fullName,
        phone: data.phone,
        city: data.city,
        avatar_url: data.avatarUrl,
        preferences: data.preferences as Json,
      })
      .eq("user_id", context.userId);
    if (error) throw new Error("Your profile could not be saved. Please try again.");
    return { ok: true };
  });
