-- Guest readers can request signed URLs for the public study-textbook catalogue.
-- This policy intentionally permits anon SELECT on objects in this bucket.
CREATE POLICY "NCERT PDFs can be signed for guest readers"
ON storage.objects
FOR SELECT
TO anon
USING (bucket_id = 'ncert-pdfs');
