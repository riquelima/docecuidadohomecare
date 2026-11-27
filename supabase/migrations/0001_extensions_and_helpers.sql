-- 0001_extensions_and_helpers.sql
-- Extensoes e funcoes utilitarias base do Salutis Care OS no PostgreSQL/Supabase.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron nao disponivel neste plano/ambiente: %', SQLERRM;
END $$;

-- Gerador de ID compativel com o formato historico de 15 caracteres alfanumericos
CREATE OR REPLACE FUNCTION public.gen_pb_id()
RETURNS text
LANGUAGE plpgsql
VOLATILE
AS $$
DECLARE
  chars constant text := 'abcdefghijklmnopqrstuvwxyz0123456789';
  res text := '';
  rnd bytea;
  i integer;
BEGIN
  rnd := gen_random_bytes(15);
  FOR i IN 0..14 LOOP
    res := res || substr(chars, (get_byte(rnd, i) % 36) + 1, 1);
  END LOOP;
  RETURN res;
END;
$$;

-- Trigger padrao de atualizacao do campo updated
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated = now();
  RETURN NEW;
END;
$$;

-- Helper: trata '' e NULL de forma uniforme como vazio (compatibilidade PocketBase)
CREATE OR REPLACE FUNCTION public.pb_nonempty(val text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(NULLIF(btrim(val), ''), NULL) IS NOT NULL;
$$;
