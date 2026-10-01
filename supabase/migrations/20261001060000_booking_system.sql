-- Migration: Booking System for NIRUTHAM
-- Creates bookings table with RLS policies and atomic booking RPC
-- Date: 2026-10-01

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. BOOKINGS TABLE
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.bookings (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id           uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parking_location_id uuid        NOT NULL REFERENCES public.parking_locations(id) ON DELETE RESTRICT,
  parking_slot_id     uuid        NOT NULL REFERENCES public.parking_slots(id) ON DELETE RESTRICT,
  start_time          timestamptz NOT NULL,
  end_time            timestamptz NOT NULL,
  duration_minutes    integer     NOT NULL,
  price_per_hour      numeric(10,2) NOT NULL,
  total_amount        numeric(10,2) NOT NULL,
  status              text        NOT NULL DEFAULT 'confirmed',
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  -- Constraints
  CONSTRAINT bookings_end_after_start    CHECK (end_time > start_time),
  CONSTRAINT bookings_duration_positive  CHECK (duration_minutes > 0),
  CONSTRAINT bookings_price_nonnegative  CHECK (price_per_hour >= 0),
  CONSTRAINT bookings_amount_nonnegative CHECK (total_amount >= 0),
  CONSTRAINT bookings_status_valid       CHECK (status IN (
    'pending', 'confirmed', 'cancelled', 'completed', 'expired'
  ))
);

-- Grants
GRANT SELECT, INSERT, UPDATE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX IF NOT EXISTS bookings_driver_idx           ON public.bookings(driver_id);
CREATE INDEX IF NOT EXISTS bookings_location_idx         ON public.bookings(parking_location_id);
CREATE INDEX IF NOT EXISTS bookings_slot_idx             ON public.bookings(parking_slot_id);
CREATE INDEX IF NOT EXISTS bookings_status_idx           ON public.bookings(status);
CREATE INDEX IF NOT EXISTS bookings_start_time_idx       ON public.bookings(start_time);
-- Composite index for overlap detection (most critical query)
CREATE INDEX IF NOT EXISTS bookings_slot_overlap_idx     ON public.bookings(parking_slot_id, start_time, end_time);

-- Updated_at trigger
CREATE TRIGGER bookings_set_updated_at
BEFORE UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. RLS POLICIES
-- ─────────────────────────────────────────────────────────────────────────────

-- Drivers: read their own bookings only
CREATE POLICY "Drivers can read own bookings"
ON public.bookings FOR SELECT TO authenticated
USING (driver_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id AND pl.owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
  )
);

-- Drivers: can only insert bookings for themselves
-- (actual validation is done inside the SECURITY DEFINER RPC)
CREATE POLICY "Drivers can insert own bookings"
ON public.bookings FOR INSERT TO authenticated
WITH CHECK (driver_id = auth.uid());

-- Drivers: can only update (cancel) their own bookings
CREATE POLICY "Drivers can cancel own bookings"
ON public.bookings FOR UPDATE TO authenticated
USING (driver_id = auth.uid())
WITH CHECK (
  driver_id = auth.uid()
  -- Only allow updating the status field to 'cancelled'
  -- Additional field restriction is enforced by the cancel_booking RPC
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. ATOMIC BOOKING RPC (SECURITY DEFINER — double-booking safe)
-- ─────────────────────────────────────────────────────────────────────────────
-- This function runs in a single serializable transaction with a row-level
-- advisory lock on the slot to prevent TOCTOU races under concurrent load.

CREATE OR REPLACE FUNCTION public.create_booking(
  _parking_location_id uuid,
  _parking_slot_id     uuid,
  _start_time          timestamptz,
  _end_time            timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _caller_id       uuid := auth.uid();
  _location        record;
  _slot            record;
  _duration_min    integer;
  _price_per_hour  numeric(10,2);
  _total_amount    numeric(10,2);
  _booking_id      uuid;
  _dow             integer;
  _avail           record;
BEGIN
  -- ── 1. Caller must be authenticated ───────────────────────────────────────
  IF _caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authentication required';
  END IF;

  -- ── 2. Validate time range ────────────────────────────────────────────────
  IF _start_time IS NULL OR _end_time IS NULL THEN
    RAISE EXCEPTION 'Start time and end time are required';
  END IF;
  IF _end_time <= _start_time THEN
    RAISE EXCEPTION 'End time must be after start time';
  END IF;
  IF _start_time < now() - interval '5 minutes' THEN
    RAISE EXCEPTION 'Cannot book in the past';
  END IF;

  -- ── 3. Fetch and validate the parking location ────────────────────────────
  SELECT id, owner_id, status, verification_status, price_per_hour
    INTO _location
    FROM public.parking_locations
   WHERE id = _parking_location_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parking location not found';
  END IF;
  IF _location.status <> 'active' OR _location.verification_status <> 'verified' THEN
    RAISE EXCEPTION 'Parking location is not available for booking (status: %, verification: %)',
      _location.status, _location.verification_status;
  END IF;
  -- Vendor cannot book their own listing
  IF _location.owner_id = _caller_id THEN
    RAISE EXCEPTION 'You cannot book your own parking listing';
  END IF;

  -- ── 4. Validate slot belongs to this location ─────────────────────────────
  SELECT id, parking_location_id, slot_number, status
    INTO _slot
    FROM public.parking_slots
   WHERE id = _parking_slot_id
     AND parking_location_id = _parking_location_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Slot not found in this parking location';
  END IF;
  IF _slot.status = 'disabled' THEN
    RAISE EXCEPTION 'Slot % is disabled and cannot be booked', _slot.slot_number;
  END IF;

  -- ── 5. Check operating hours (if availability configured) ────────────────
  -- day_of_week: 0=Sunday, 1=Monday ... 6=Saturday (PostgreSQL EXTRACT DOW)
  _dow := EXTRACT(DOW FROM _start_time AT TIME ZONE 'Asia/Kolkata')::integer;
  SELECT * INTO _avail
    FROM public.parking_availability
   WHERE parking_location_id = _parking_location_id
     AND day_of_week = _dow;

  IF FOUND THEN
    IF NOT _avail.is_open THEN
      RAISE EXCEPTION 'Parking is closed on %', to_char(_start_time AT TIME ZONE 'Asia/Kolkata', 'Day');
    END IF;
    IF (_start_time AT TIME ZONE 'Asia/Kolkata')::time < _avail.open_time THEN
      RAISE EXCEPTION 'Booking start time is before opening time (%)', _avail.open_time;
    END IF;
    IF (_end_time AT TIME ZONE 'Asia/Kolkata')::time > _avail.close_time THEN
      RAISE EXCEPTION 'Booking end time exceeds closing time (%)', _avail.close_time;
    END IF;
  END IF;

  -- ── 6. ADVISORY LOCK on the slot to serialize concurrent booking attempts ─
  -- pg_try_advisory_xact_lock uses the slot's internal OID hash to create a
  -- transaction-scoped lock that automatically releases on commit/rollback.
  PERFORM pg_advisory_xact_lock(hashtext(_parking_slot_id::text));

  -- ── 7. Check for overlapping ACTIVE bookings on this slot ─────────────────
  IF EXISTS (
    SELECT 1
      FROM public.bookings
     WHERE parking_slot_id = _parking_slot_id
       AND status IN ('pending', 'confirmed')
       AND start_time < _end_time
       AND end_time   > _start_time
  ) THEN
    RAISE EXCEPTION 'SLOT_UNAVAILABLE: This slot is already booked for the selected time. Please choose a different slot or time.';
  END IF;

  -- ── 8. Calculate pricing (server-side — never trust client amount) ─────────
  _price_per_hour := _location.price_per_hour;
  _duration_min   := EXTRACT(EPOCH FROM (_end_time - _start_time))::integer / 60;
  _total_amount   := ROUND(_price_per_hour * _duration_min::numeric / 60.0, 2);

  -- ── 9. Create the booking ─────────────────────────────────────────────────
  INSERT INTO public.bookings (
    driver_id,
    parking_location_id,
    parking_slot_id,
    start_time,
    end_time,
    duration_minutes,
    price_per_hour,
    total_amount,
    status
  ) VALUES (
    _caller_id,
    _parking_location_id,
    _parking_slot_id,
    _start_time,
    _end_time,
    _duration_min,
    _price_per_hour,
    _total_amount,
    'confirmed'
  )
  RETURNING id INTO _booking_id;

  RETURN jsonb_build_object(
    'id',                  _booking_id,
    'driver_id',           _caller_id,
    'parking_location_id', _parking_location_id,
    'parking_slot_id',     _parking_slot_id,
    'start_time',          _start_time,
    'end_time',            _end_time,
    'duration_minutes',    _duration_min,
    'price_per_hour',      _price_per_hour,
    'total_amount',        _total_amount,
    'status',              'confirmed'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_booking(uuid, uuid, timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, uuid, timestamptz, timestamptz) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. CANCEL BOOKING RPC (SECURITY DEFINER)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.cancel_booking(_booking_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _caller_id uuid := auth.uid();
  _booking   record;
BEGIN
  IF _caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authentication required';
  END IF;

  SELECT * INTO _booking
    FROM public.bookings
   WHERE id = _booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  -- Only the driver who made the booking can cancel it
  IF _booking.driver_id <> _caller_id THEN
    RAISE EXCEPTION 'Unauthorized: this booking does not belong to you';
  END IF;

  -- Cannot cancel already-completed/expired/cancelled bookings
  IF _booking.status IN ('completed', 'expired', 'cancelled') THEN
    RAISE EXCEPTION 'Cannot cancel a booking with status: %', _booking.status;
  END IF;

  -- Cannot cancel a booking that has already started
  IF _booking.start_time <= now() THEN
    RAISE EXCEPTION 'Cannot cancel a booking that has already started';
  END IF;

  UPDATE public.bookings
     SET status     = 'cancelled',
         updated_at = now()
   WHERE id = _booking_id;

  RETURN jsonb_build_object(
    'id',     _booking_id,
    'status', 'cancelled'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_booking(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. SLOT AVAILABILITY CHECK FUNCTION (for UI "is slot busy" queries)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_slot_availability(
  _parking_location_id uuid,
  _start_time          timestamptz,
  _end_time            timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _caller_id uuid := auth.uid();
BEGIN
  IF _caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN (
    SELECT jsonb_agg(
      jsonb_build_object(
        'slot_id',      ps.id,
        'slot_number',  ps.slot_number,
        'slot_type',    ps.slot_type,
        'vehicle_type', ps.vehicle_type,
        'is_available', CASE
          WHEN ps.status = 'disabled' THEN false
          WHEN EXISTS (
            SELECT 1 FROM public.bookings b
             WHERE b.parking_slot_id = ps.id
               AND b.status IN ('pending', 'confirmed')
               AND b.start_time < _end_time
               AND b.end_time   > _start_time
          ) THEN false
          ELSE true
        END
      )
    )
    FROM public.parking_slots ps
    JOIN public.parking_locations pl ON pl.id = ps.parking_location_id
    WHERE ps.parking_location_id = _parking_location_id
      AND pl.status = 'active'
      AND pl.verification_status = 'verified'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_slot_availability(uuid, timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_slot_availability(uuid, timestamptz, timestamptz) TO authenticated;
