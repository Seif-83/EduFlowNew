-- EduFlow Storage setup (run in Supabase SQL Editor)
-- Creates the bucket used by study-material uploads.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'course-materials',
  'course-materials',
  true,
  52428800,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "course materials public read" ON storage.objects;
CREATE POLICY "course materials public read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'course-materials');

DROP POLICY IF EXISTS "course materials authenticated upload" ON storage.objects;
CREATE POLICY "course materials authenticated upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'course-materials');

DROP POLICY IF EXISTS "course materials authenticated update" ON storage.objects;
CREATE POLICY "course materials authenticated update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'course-materials')
WITH CHECK (bucket_id = 'course-materials');

DROP POLICY IF EXISTS "course materials authenticated delete" ON storage.objects;
CREATE POLICY "course materials authenticated delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'course-materials');
