-- Migration: allow authenticated users to call complete_account_onboarding
-- This removes the dependency on SUPABASE_SERVICE_ROLE_KEY for onboarding.
--
-- Security notes:
--   1. The RPC is SECURITY DEFINER, so it still runs with elevated privileges
--      internally — RLS on user_roles is not relied upon for the insert.
--   2. The function body validates that _role IN ('driver','vendor'), blocking
--      admin self-assignment.
--   3. The function body validates that _user_id = auth.uid(), so a caller
--      cannot onboard a different user.
--   4. Adding an INSERT policy on user_roles for 'authenticated' is also
--      required so that the SECURITY DEFINER function can succeed when called
--      by an authenticated user (Supabase evaluates policies on the calling
--      role before entering a SECURITY DEFINER context in some configurations).

-- 1. Grant EXECUTE on the onboarding RPC to authenticated users.
GRANT EXECUTE ON FUNCTION public.complete_account_onboarding(uuid, public.app_role, text, text) TO authenticated;

-- 2. Allow authenticated users to insert their own role, restricted to
--    driver/vendor only (prevents admin self-assignment at the RLS layer too).
CREATE POLICY "Members can insert their own role during onboarding"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND role IN ('driver'::public.app_role, 'vendor'::public.app_role)
  );
