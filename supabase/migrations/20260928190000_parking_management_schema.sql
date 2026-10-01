-- Migration: Parking Management Schema for NIRUTHAM
-- Creates parking_locations, parking_slots, parking_images, parking_amenities, parking_rules, parking_availability

-- 1. Parking Locations Table
CREATE TABLE IF NOT EXISTS public.parking_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  address text NOT NULL,
  area text NOT NULL,
  city text NOT NULL,
  state text NOT NULL DEFAULT 'Tamil Nadu',
  pincode text NOT NULL,
  latitude double precision,
  longitude double precision,
  parking_type text NOT NULL DEFAULT 'private',
  total_slots integer NOT NULL DEFAULT 0,
  price_per_hour numeric(10, 2) NOT NULL DEFAULT 0,
  price_per_day numeric(10, 2),
  status text NOT NULL DEFAULT 'draft',
  verification_status text NOT NULL DEFAULT 'unverified',
  rejection_reason text,
  peak_hour_rate numeric(10, 2),
  weekend_rate numeric(10, 2),
  pricing_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parking_title_length CHECK (char_length(btrim(title)) BETWEEN 3 AND 150),
  CONSTRAINT parking_description_length CHECK (char_length(btrim(description)) BETWEEN 10 AND 2000),
  CONSTRAINT parking_address_length CHECK (char_length(btrim(address)) BETWEEN 5 AND 300),
  CONSTRAINT parking_area_length CHECK (char_length(btrim(area)) BETWEEN 2 AND 100),
  CONSTRAINT parking_city_length CHECK (char_length(btrim(city)) BETWEEN 2 AND 100),
  CONSTRAINT parking_pincode_format CHECK (pincode ~ '^[0-9]{6}$'),
  CONSTRAINT parking_price_per_hour_nonnegative CHECK (price_per_hour >= 0),
  CONSTRAINT parking_price_per_day_nonnegative CHECK (price_per_day IS NULL OR price_per_day >= 0),
  CONSTRAINT parking_total_slots_nonnegative CHECK (total_slots >= 0),
  CONSTRAINT parking_type_valid CHECK (parking_type IN ('private', 'residential', 'commercial', 'office', 'mall', 'roadside', 'other')),
  CONSTRAINT parking_status_valid CHECK (status IN ('draft', 'pending_verification', 'active', 'rejected', 'suspended', 'inactive')),
  CONSTRAINT parking_verification_status_valid CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parking_locations TO authenticated;
GRANT ALL ON public.parking_locations TO service_role;
ALTER TABLE public.parking_locations ENABLE ROW LEVEL SECURITY;

-- 2. Parking Slots Table
CREATE TABLE IF NOT EXISTS public.parking_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parking_location_id uuid NOT NULL REFERENCES public.parking_locations(id) ON DELETE CASCADE,
  slot_number text NOT NULL,
  slot_type text NOT NULL DEFAULT 'standard',
  vehicle_type text NOT NULL DEFAULT 'car',
  status text NOT NULL DEFAULT 'available',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parking_slots_number_unique UNIQUE (parking_location_id, slot_number),
  CONSTRAINT parking_slots_slot_number_length CHECK (char_length(btrim(slot_number)) BETWEEN 1 AND 20),
  CONSTRAINT parking_slots_slot_type_valid CHECK (slot_type IN ('standard', 'compact', 'large', 'accessible', 'two_wheeler')),
  CONSTRAINT parking_slots_vehicle_type_valid CHECK (vehicle_type IN ('car', 'bike', 'suv', 'other')),
  CONSTRAINT parking_slots_status_valid CHECK (status IN ('available', 'occupied', 'reserved', 'disabled'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parking_slots TO authenticated;
GRANT ALL ON public.parking_slots TO service_role;
ALTER TABLE public.parking_slots ENABLE ROW LEVEL SECURITY;

-- 3. Parking Images Table
CREATE TABLE IF NOT EXISTS public.parking_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parking_location_id uuid NOT NULL REFERENCES public.parking_locations(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parking_images_url_nonempty CHECK (char_length(btrim(image_url)) > 0)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parking_images TO authenticated;
GRANT ALL ON public.parking_images TO service_role;
ALTER TABLE public.parking_images ENABLE ROW LEVEL SECURITY;

-- 4. Parking Amenities Table
CREATE TABLE IF NOT EXISTS public.parking_amenities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parking_location_id uuid NOT NULL REFERENCES public.parking_locations(id) ON DELETE CASCADE,
  amenity text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parking_amenities_unique UNIQUE (parking_location_id, amenity),
  CONSTRAINT parking_amenity_length CHECK (char_length(btrim(amenity)) BETWEEN 2 AND 80)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parking_amenities TO authenticated;
GRANT ALL ON public.parking_amenities TO service_role;
ALTER TABLE public.parking_amenities ENABLE ROW LEVEL SECURITY;

-- 5. Parking Rules Table
CREATE TABLE IF NOT EXISTS public.parking_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parking_location_id uuid NOT NULL REFERENCES public.parking_locations(id) ON DELETE CASCADE,
  rule text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parking_rules_rule_length CHECK (char_length(btrim(rule)) BETWEEN 3 AND 250)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parking_rules TO authenticated;
GRANT ALL ON public.parking_rules TO service_role;
ALTER TABLE public.parking_rules ENABLE ROW LEVEL SECURITY;

-- 6. Parking Availability Table
CREATE TABLE IF NOT EXISTS public.parking_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parking_location_id uuid NOT NULL REFERENCES public.parking_locations(id) ON DELETE CASCADE,
  day_of_week integer NOT NULL,
  is_open boolean NOT NULL DEFAULT true,
  open_time time NOT NULL DEFAULT '06:00:00',
  close_time time NOT NULL DEFAULT '22:00:00',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parking_availability_day_valid CHECK (day_of_week BETWEEN 0 AND 6),
  CONSTRAINT parking_availability_unique_day UNIQUE (parking_location_id, day_of_week)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parking_availability TO authenticated;
GRANT ALL ON public.parking_availability TO service_role;
ALTER TABLE public.parking_availability ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX IF NOT EXISTS parking_locations_owner_idx ON public.parking_locations(owner_id);
CREATE INDEX IF NOT EXISTS parking_locations_status_idx ON public.parking_locations(status);
CREATE INDEX IF NOT EXISTS parking_locations_city_idx ON public.parking_locations(city);
CREATE INDEX IF NOT EXISTS parking_slots_location_idx ON public.parking_slots(parking_location_id);
CREATE INDEX IF NOT EXISTS parking_images_location_idx ON public.parking_images(parking_location_id);
CREATE INDEX IF NOT EXISTS parking_amenities_location_idx ON public.parking_amenities(parking_location_id);
CREATE INDEX IF NOT EXISTS parking_rules_location_idx ON public.parking_rules(parking_location_id);
CREATE INDEX IF NOT EXISTS parking_availability_location_idx ON public.parking_availability(parking_location_id);

-- Triggers for updated_at
CREATE TRIGGER parking_locations_set_updated_at
BEFORE UPDATE ON public.parking_locations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER parking_slots_set_updated_at
BEFORE UPDATE ON public.parking_slots
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS Policies: parking_locations
CREATE POLICY "Vendors can view their own parking locations"
ON public.parking_locations FOR SELECT TO authenticated
USING (
  auth.uid() = owner_id
  OR (status = 'active' AND verification_status = 'verified')
  OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Vendors can insert their own parking locations"
ON public.parking_locations FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = owner_id
  AND (verification_status IN ('unverified', 'pending'))
);

CREATE POLICY "Vendors can update their own parking locations"
ON public.parking_locations FOR UPDATE TO authenticated
USING (
  auth.uid() = owner_id
  OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
)
WITH CHECK (
  (
    auth.uid() = owner_id
    AND (
      verification_status IN ('unverified', 'pending')
      OR verification_status = (SELECT pl.verification_status FROM public.parking_locations pl WHERE pl.id = id)
    )
  )
  OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Vendors can delete their own parking locations"
ON public.parking_locations FOR DELETE TO authenticated
USING (
  auth.uid() = owner_id
  OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

-- RLS Policies: parking_slots
CREATE POLICY "View parking slots"
ON public.parking_slots FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR (pl.status = 'active' AND pl.verification_status = 'verified')
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can insert parking slots"
ON public.parking_slots FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can update parking slots"
ON public.parking_slots FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can delete parking slots"
ON public.parking_slots FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

-- RLS Policies: parking_images
CREATE POLICY "View parking images"
ON public.parking_images FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR (pl.status = 'active' AND pl.verification_status = 'verified')
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can insert parking images"
ON public.parking_images FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can update parking images"
ON public.parking_images FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can delete parking images"
ON public.parking_images FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

-- RLS Policies: parking_amenities
CREATE POLICY "View parking amenities"
ON public.parking_amenities FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR (pl.status = 'active' AND pl.verification_status = 'verified')
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can insert parking amenities"
ON public.parking_amenities FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can delete parking amenities"
ON public.parking_amenities FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

-- RLS Policies: parking_rules
CREATE POLICY "View parking rules"
ON public.parking_rules FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR (pl.status = 'active' AND pl.verification_status = 'verified')
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can insert parking rules"
ON public.parking_rules FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can delete parking rules"
ON public.parking_rules FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

-- RLS Policies: parking_availability
CREATE POLICY "View parking availability"
ON public.parking_availability FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR (pl.status = 'active' AND pl.verification_status = 'verified')
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can insert parking availability"
ON public.parking_availability FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can update parking availability"
ON public.parking_availability FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

CREATE POLICY "Vendors can delete parking availability"
ON public.parking_availability FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.parking_locations pl
    WHERE pl.id = parking_location_id
    AND (
      pl.owner_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
    )
  )
);

-- Storage bucket configuration for parking-images
INSERT INTO storage.buckets (id, name, public)
VALUES ('parking-images', 'parking-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

CREATE POLICY "Public can view parking images"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'parking-images');

CREATE POLICY "Members can upload their parking images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'parking-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg', 'jpeg', 'png', 'webp', 'avif'])
);

CREATE POLICY "Members can replace their parking images"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'parking-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'parking-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg', 'jpeg', 'png', 'webp', 'avif'])
);

CREATE POLICY "Members can remove their parking images"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'parking-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
