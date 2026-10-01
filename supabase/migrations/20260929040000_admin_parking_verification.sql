-- Migration: Admin Parking Verification Workflow
-- Adds audit columns, rejection tracking, and a SECURITY DEFINER RPC for admin approval/rejection
-- Does NOT modify existing RLS policies (admin SELECT/UPDATE coverage already exists)

-- 1. Add audit columns to parking_locations
ALTER TABLE public.parking_locations
  ADD COLUMN IF NOT EXISTS submitted_at  timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_at   timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by   uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- rejection_reason already exists from original schema (added in first migration)

-- 2. Index for fast pending queries
CREATE INDEX IF NOT EXISTS parking_locations_verification_idx
  ON public.parking_locations(verification_status, status);

CREATE INDEX IF NOT EXISTS parking_locations_reviewed_by_idx
  ON public.parking_locations(reviewed_by);

-- 3. When a listing transitions to pending_verification, auto-stamp submitted_at
CREATE OR REPLACE FUNCTION public.stamp_parking_submitted_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Set submitted_at the first time status becomes pending_verification
  IF NEW.status = 'pending_verification' AND OLD.status <> 'pending_verification' THEN
    IF NEW.submitted_at IS NULL THEN
      NEW.submitted_at := now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS parking_locations_stamp_submitted ON public.parking_locations;
CREATE TRIGGER parking_locations_stamp_submitted
  BEFORE UPDATE ON public.parking_locations
  FOR EACH ROW EXECUTE FUNCTION public.stamp_parking_submitted_at();

-- Also stamp on INSERT when directly submitted
CREATE OR REPLACE FUNCTION public.stamp_parking_submitted_at_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'pending_verification' AND NEW.submitted_at IS NULL THEN
    NEW.submitted_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS parking_locations_stamp_submitted_insert ON public.parking_locations;
CREATE TRIGGER parking_locations_stamp_submitted_insert
  BEFORE INSERT ON public.parking_locations
  FOR EACH ROW EXECUTE FUNCTION public.stamp_parking_submitted_at_insert();

-- 4. SECURITY DEFINER RPC: admin_verify_parking_listing
--    Only callable by users whose DB role in user_roles = 'admin'.
--    Validates: caller is admin, listing exists and is pending_verification,
--               transition is valid (approve → active/verified, reject → rejected/rejected).
--    Prevents vendor self-approval entirely.
CREATE OR REPLACE FUNCTION public.admin_verify_parking_listing(
  _listing_id       uuid,
  _action           text,          -- 'approve' | 'reject'
  _rejection_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _caller_id   uuid := auth.uid();
  _caller_role text;
  _listing     record;
  _new_status          text;
  _new_verification    text;
BEGIN
  -- 1. Validate action value
  IF _action NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Invalid action: must be ''approve'' or ''reject''';
  END IF;

  -- 2. Confirm caller is an admin (server-side, cannot be spoofed by client)
  SELECT role INTO _caller_role
    FROM public.user_roles
   WHERE user_id = _caller_id
   LIMIT 1;

  IF _caller_role IS NULL OR _caller_role <> 'admin' THEN
    RAISE EXCEPTION 'Unauthorized: admin role required';
  END IF;

  -- 3. Fetch listing
  SELECT id, owner_id, status, verification_status
    INTO _listing
    FROM public.parking_locations
   WHERE id = _listing_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing not found';
  END IF;

  -- 4. Enforce pending_verification as the only valid source state
  IF _listing.status <> 'pending_verification' OR _listing.verification_status <> 'pending' THEN
    RAISE EXCEPTION 'Listing is not in pending_verification state (current: %, %)',
      _listing.status, _listing.verification_status;
  END IF;

  -- 5. Prevent admin from approving their own vendor listing
  --    (edge case: if admin also has a vendor listing under the same account)
  IF _listing.owner_id = _caller_id THEN
    RAISE EXCEPTION 'Conflict: admins cannot verify their own listings';
  END IF;

  -- 6. Require rejection reason when rejecting
  IF _action = 'reject' AND (
    _rejection_reason IS NULL OR btrim(_rejection_reason) = ''
  ) THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  -- 7. Compute target states
  IF _action = 'approve' THEN
    _new_status       := 'active';
    _new_verification := 'verified';
  ELSE
    _new_status       := 'rejected';
    _new_verification := 'rejected';
  END IF;

  -- 8. Apply the update
  UPDATE public.parking_locations
     SET status             = _new_status,
         verification_status = _new_verification,
         rejection_reason   = CASE WHEN _action = 'reject' THEN btrim(_rejection_reason) ELSE NULL END,
         reviewed_at        = now(),
         reviewed_by        = _caller_id,
         updated_at         = now()
   WHERE id = _listing_id;

  RETURN jsonb_build_object(
    'id',                  _listing_id,
    'status',              _new_status,
    'verification_status', _new_verification,
    'reviewed_by',         _caller_id,
    'reviewed_at',         now()
  );
END;
$$;

-- 5. Grant EXECUTE to authenticated only (internal validation enforces admin role)
REVOKE ALL ON FUNCTION public.admin_verify_parking_listing(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_verify_parking_listing(uuid, text, text) TO authenticated;

-- 6. Admin stats function (safe, read-only, admin-only)
CREATE OR REPLACE FUNCTION public.get_admin_parking_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _caller_id   uuid := auth.uid();
  _caller_role text;
BEGIN
  SELECT role INTO _caller_role
    FROM public.user_roles
   WHERE user_id = _caller_id
   LIMIT 1;

  IF _caller_role IS NULL OR _caller_role <> 'admin' THEN
    RAISE EXCEPTION 'Unauthorized: admin role required';
  END IF;

  RETURN (
    SELECT jsonb_build_object(
      'pending',  COUNT(*) FILTER (WHERE status = 'pending_verification' AND verification_status = 'pending'),
      'active',   COUNT(*) FILTER (WHERE status = 'active' AND verification_status = 'verified'),
      'rejected', COUNT(*) FILTER (WHERE verification_status = 'rejected'),
      'total',    COUNT(*)
    )
    FROM public.parking_locations
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_parking_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_parking_stats() TO authenticated;
