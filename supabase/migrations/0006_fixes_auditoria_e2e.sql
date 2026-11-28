-- 0006_fixes_auditoria_e2e.sql
-- Correções da Auditoria E2E Pós-Migração e Hardening RLS / Triggers / Storage.
-- Todas as instruções são idempotentes para aplicação segura via `supabase db push`.

-- 1. Trigger fn_bloqueio_proposta_duplicada: coluna real em public.propostas é `numero_proposta` (não `numero`).
CREATE OR REPLACE FUNCTION public.fn_bloqueio_proposta_duplicada()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ativa record;
BEGIN
  IF NOT public.pb_nonempty(NEW.estudo_comercial_id) OR public.pb_nonempty(NEW.workflow_origem_id) THEN
    RETURN NEW;
  END IF;

  SELECT p.numero_proposta, p.status INTO ativa
  FROM public.propostas p
  WHERE p.estudo_comercial_id = NEW.estudo_comercial_id
    AND COALESCE(p.status, '') NOT IN ('aprovada', 'rejeitada', 'expirada', 'convertida', 'historica')
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'Este Estudo Comercial já possui uma Proposta ativa (%, status "%"). Cada Estudo Comercial tem UMA Proposta ativa: para apresentar valores ou jornadas diferentes ao cliente, adicione Cenários dentro da Proposta existente em vez de criar outra Proposta.',
      COALESCE(NULLIF(ativa.numero_proposta, ''), 'sem número'), COALESCE(NULLIF(ativa.status, ''), 'rascunho')
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Trigger fn_alerta_recebimento_vencido: coluna real em public.recebimentos_clientes é `valor_receber` (não `valor_faturado`).
CREATE OR REPLACE FUNCTION public.fn_alerta_recebimento_vencido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  nome_pac text;
  saldo numeric;
BEGIN
  IF NEW.status <> 'pendente' OR NEW.data_vencimento IS NULL THEN
    RETURN NULL;
  END IF;
  IF NEW.data_vencimento >= now() THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(NULLIF(nome, ''), 'Paciente') INTO nome_pac FROM public.pacientes WHERE id = NEW.paciente_id;
  saldo := COALESCE(NEW.saldo_receber, NEW.valor_receber, 0);
  INSERT INTO public.alertas (tipo, descricao, status)
  VALUES (
    'recebimento_cliente',
    COALESCE(nome_pac, 'Paciente') || ' - Recebimento vencido de R$ ' || saldo::text || ' referente a ' || COALESCE(NEW.mes, ''),
    'ativo'
  );
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

-- 3. Tabela regras_negocio (BRE): garante existência sem 404 caso bre.inicializar() consulte o banco.
CREATE TABLE IF NOT EXISTS public."regras_negocio" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "codigo" text UNIQUE NOT NULL,
  "nome" text DEFAULT '',
  "descricao" text DEFAULT '',
  "categoria" text DEFAULT '',
  "prioridade" integer DEFAULT 100,
  "ativo" boolean NOT NULL DEFAULT true,
  "versao" integer DEFAULT 1,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public."regras_negocio" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_regras_negocio_select" ON public."regras_negocio";
CREATE POLICY "pol_regras_negocio_select" ON public."regras_negocio"
  FOR SELECT TO authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_regras_negocio_admin_write" ON public."regras_negocio";
CREATE POLICY "pol_regras_negocio_admin_write" ON public."regras_negocio"
  FOR ALL TO authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() = 'admin')
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() = 'admin');

-- 4. Paridade RLS: config_faturamento e config_pagamento permitem acesso ao perfil `financeiro` (e leitura a `coordenacao`).
DROP POLICY IF EXISTS "pol_config_faturamento_select" ON public."config_faturamento";
CREATE POLICY "pol_config_faturamento_select" ON public."config_faturamento"
  FOR SELECT TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro', 'coordenacao'));
DROP POLICY IF EXISTS "pol_config_faturamento_insert" ON public."config_faturamento";
CREATE POLICY "pol_config_faturamento_insert" ON public."config_faturamento"
  FOR INSERT TO anon, authenticated
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'));
DROP POLICY IF EXISTS "pol_config_faturamento_update" ON public."config_faturamento";
CREATE POLICY "pol_config_faturamento_update" ON public."config_faturamento"
  FOR UPDATE TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'))
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'));

DROP POLICY IF EXISTS "pol_config_pagamento_select" ON public."config_pagamento";
CREATE POLICY "pol_config_pagamento_select" ON public."config_pagamento"
  FOR SELECT TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro', 'coordenacao'));
DROP POLICY IF EXISTS "pol_config_pagamento_insert" ON public."config_pagamento";
CREATE POLICY "pol_config_pagamento_insert" ON public."config_pagamento"
  FOR INSERT TO anon, authenticated
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'));
DROP POLICY IF EXISTS "pol_config_pagamento_update" ON public."config_pagamento";
CREATE POLICY "pol_config_pagamento_update" ON public."config_pagamento"
  FOR UPDATE TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'))
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'));

-- 5. Hardening RLS: restringe tabelas operacionais/financeiras para evitar escrita por perfis somente-leitura/cuidador.
DROP POLICY IF EXISTS "pol_historico_recebimentos_select" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_select" ON public."historico_recebimentos"
  FOR SELECT TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro', 'coordenacao'));
DROP POLICY IF EXISTS "pol_historico_recebimentos_insert" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_insert" ON public."historico_recebimentos"
  FOR INSERT TO anon, authenticated
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'));
DROP POLICY IF EXISTS "pol_historico_recebimentos_update" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_update" ON public."historico_recebimentos"
  FOR UPDATE TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'))
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'));
DROP POLICY IF EXISTS "pol_historico_recebimentos_delete" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_delete" ON public."historico_recebimentos"
  FOR DELETE TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "pol_atendimento_faturamento_locks_insert" ON public."atendimento_faturamento_locks";
CREATE POLICY "pol_atendimento_faturamento_locks_insert" ON public."atendimento_faturamento_locks"
  FOR INSERT TO anon, authenticated
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro', 'coordenacao'));
DROP POLICY IF EXISTS "pol_atendimento_faturamento_locks_delete" ON public."atendimento_faturamento_locks";
CREATE POLICY "pol_atendimento_faturamento_locks_delete" ON public."atendimento_faturamento_locks"
  FOR DELETE TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'financeiro'));

DROP POLICY IF EXISTS "pol_paciente_transicao_estado_insert" ON public."paciente_transicao_estado";
CREATE POLICY "pol_paciente_transicao_estado_insert" ON public."paciente_transicao_estado"
  FOR INSERT TO anon, authenticated
  WITH CHECK (public.current_auth_id() IS NOT NULL AND public.current_user_role() IN ('admin', 'coordenacao', 'enfermagem', 'comercial'));
DROP POLICY IF EXISTS "pol_paciente_transicao_estado_delete" ON public."paciente_transicao_estado";
CREATE POLICY "pol_paciente_transicao_estado_delete" ON public."paciente_transicao_estado"
  FOR DELETE TO anon, authenticated
  USING (public.current_auth_id() IS NOT NULL AND public.current_user_role() = 'admin');

-- 6. Storage hardening: restringe escrita/exclusão em buckets aos perfis operacionais/administrativos.
DROP POLICY IF EXISTS "salutis_storage_insert" ON storage.objects;
CREATE POLICY "salutis_storage_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('salutis-public', 'salutis-private')
    AND public.current_auth_id() IS NOT NULL
    AND public.current_user_role() IN ('admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh')
  );

DROP POLICY IF EXISTS "salutis_storage_update" ON storage.objects;
CREATE POLICY "salutis_storage_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('salutis-public', 'salutis-private')
    AND public.current_auth_id() IS NOT NULL
    AND public.current_user_role() IN ('admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh')
  );

DROP POLICY IF EXISTS "salutis_storage_delete" ON storage.objects;
CREATE POLICY "salutis_storage_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('salutis-public', 'salutis-private')
    AND public.current_auth_id() IS NOT NULL
    AND public.current_user_role() IN ('admin', 'financeiro', 'coordenacao', 'rh')
  );
