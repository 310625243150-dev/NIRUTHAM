ALTER TABLE public.profiles
  ADD COLUMN city text;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_city_length CHECK (city IS NULL OR char_length(btrim(city)) BETWEEN 2 AND 100),
  ADD CONSTRAINT profiles_preferences_object CHECK (jsonb_typeof(preferences) = 'object');

DROP POLICY IF EXISTS "Members can delete their own profile" ON public.profiles;
REVOKE DELETE ON public.profiles FROM authenticated;

CREATE INDEX user_roles_role_idx ON public.user_roles(role);

CREATE POLICY "Members can view their own avatars"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Members can upload their own avatars"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg', 'jpeg', 'png', 'webp'])
);

CREATE POLICY "Members can replace their own avatars"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'avatars'
  AND owner_id = auth.uid()::text
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars'
  AND owner_id = auth.uid()::text
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg', 'jpeg', 'png', 'webp'])
);

CREATE POLICY "Members can remove their own avatars"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars'
  AND owner_id = auth.uid()::text
  AND (storage.foldername(name))[1] = auth.uid()::text
);