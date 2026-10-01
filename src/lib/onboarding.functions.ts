import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const completeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        role: z.enum(["driver", "vendor"]),
        fullName: z.string().trim().min(2).max(120),
        phone: z.string().trim().min(7).max(24).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: assignedRole, error } = await context.supabase.rpc(
      "complete_account_onboarding",
      {
        _user_id: context.userId,
        _role: data.role,
        _full_name: data.fullName,
        _phone: data.phone ?? "",
      },
    );
    if (error || !assignedRole)
      throw new Error("We couldn't set up your workspace. Please try again.");
    return { role: assignedRole as "driver" | "vendor" };
  });
