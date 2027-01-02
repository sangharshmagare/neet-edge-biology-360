-- Authenticated students can read NCERT PDFs in the private bucket.
CREATE POLICY "Authenticated students can read NCERT PDFs"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'ncert-pdfs');
