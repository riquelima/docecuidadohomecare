-- 0005_storage_buckets.sql
-- Buckets e politicas de Storage para substituir pb.files do PocketBase.

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('salutis-public', 'salutis-public', true),
  ('salutis-private', 'salutis-private', false)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

-- Leitura publica para salutis-public; autenticada para salutis-private
DROP POLICY IF EXISTS "salutis_public_read" ON storage.objects;
CREATE POLICY "salutis_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'salutis-public');

DROP POLICY IF EXISTS "salutis_private_read" ON storage.objects;
CREATE POLICY "salutis_private_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'salutis-private');

-- Upload / atualizacao / remocao para usuarios autenticados
DROP POLICY IF EXISTS "salutis_storage_insert" ON storage.objects;
CREATE POLICY "salutis_storage_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id IN ('salutis-public', 'salutis-private'));

DROP POLICY IF EXISTS "salutis_storage_update" ON storage.objects;
CREATE POLICY "salutis_storage_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id IN ('salutis-public', 'salutis-private'));

DROP POLICY IF EXISTS "salutis_storage_delete" ON storage.objects;
CREATE POLICY "salutis_storage_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id IN ('salutis-public', 'salutis-private'));
