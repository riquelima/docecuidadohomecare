-- 0004_triggers_and_functions.sql
-- Conversao dos hooks de servidor (apps/pocketbase/pb_hooks/*.pb.js) para
-- PostgreSQL triggers, funcoes, pg_cron e Supabase Realtime.

-- ── 1. seguranca-role-guard ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_seguranca_role_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS NOT DISTINCT FROM OLD.role THEN
    RETURN NEW;
  END IF;

  IF auth.role() = 'service_role' OR public.current_user_role() = 'admin' THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Alteração de perfil (role) permitida apenas a administradores.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_users_role_guard ON public.users;
CREATE TRIGGER trg_users_role_guard
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_seguranca_role_guard();

-- ── 2. paciente-codigo-operacional ────────────────────────────────────────────
CREATE SEQUENCE IF NOT EXISTS public.paciente_codigo_seq START 1;

CREATE OR REPLACE FUNCTION public.fn_paciente_codigo_operacional()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  candidato text;
  tentativa integer := 0;
BEGIN
  IF TG_OP = 'INSERT' THEN
    LOOP
      tentativa := tentativa + 1;
      candidato := 'PAC-' || lpad(nextval('public.paciente_codigo_seq')::text, 5, '0');
      IF NOT EXISTS (SELECT 1 FROM public.pacientes WHERE codigo = candidato) THEN
        NEW.codigo := candidato;
        RETURN NEW;
      END IF;
      IF tentativa >= 20 THEN
        RAISE EXCEPTION 'Não foi possível gerar o código operacional do paciente. Criação bloqueada por segurança.'
          USING ERRCODE = 'P0001';
      END IF;
    END LOOP;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF public.pb_nonempty(OLD.codigo) AND COALESCE(NEW.codigo, '') IS DISTINCT FROM COALESCE(OLD.codigo, '') THEN
      RAISE EXCEPTION 'pacientes.codigo é imutável após definido — não pode ser alterado por update.'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pacientes_codigo_operacional ON public.pacientes;
CREATE TRIGGER trg_pacientes_codigo_operacional
  BEFORE INSERT OR UPDATE ON public.pacientes
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_paciente_codigo_operacional();

-- ── 3. bloqueio-conflito-escala ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_bloqueio_conflito_escala()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  data_fmt text;
  conflito record;
  nome_cuidadora text;
  nome_outro_pac text;
BEGIN
  IF COALESCE(NEW.estado, '') = 'cancelado' OR NEW.data IS NULL THEN
    RETURN NEW;
  END IF;

  data_fmt := to_char(NEW.data AT TIME ZONE 'UTC', 'YYYY-MM-DD');

  IF public.pb_nonempty(NEW.cuidadora_diurno_id) THEN
    SELECT a.id, a.paciente_id INTO conflito
    FROM public.atendimentos a
    WHERE a.id <> NEW.id
      AND COALESCE(a.estado, '') <> 'cancelado'
      AND a.cuidadora_diurno_id = NEW.cuidadora_diurno_id
      AND to_char(a.data AT TIME ZONE 'UTC', 'YYYY-MM-DD') = data_fmt
      AND a.paciente_id IS DISTINCT FROM NEW.paciente_id
    LIMIT 1;

    IF FOUND THEN
      SELECT COALESCE(NULLIF(nome, ''), 'Cuidadora') INTO nome_cuidadora FROM public.cuidadoras WHERE id = NEW.cuidadora_diurno_id;
      SELECT COALESCE(NULLIF(nome, ''), 'outro paciente') INTO nome_outro_pac FROM public.pacientes WHERE id = conflito.paciente_id;
      RAISE EXCEPTION '% já está escalada (diurno) para "%" em %. Escolha outra cuidadora ou outro turno.',
        COALESCE(nome_cuidadora, 'Cuidadora'), COALESCE(nome_outro_pac, 'outro paciente'), data_fmt
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF public.pb_nonempty(NEW.cuidadora_noturno_id) THEN
    SELECT a.id, a.paciente_id INTO conflito
    FROM public.atendimentos a
    WHERE a.id <> NEW.id
      AND COALESCE(a.estado, '') <> 'cancelado'
      AND a.cuidadora_noturno_id = NEW.cuidadora_noturno_id
      AND to_char(a.data AT TIME ZONE 'UTC', 'YYYY-MM-DD') = data_fmt
      AND a.paciente_id IS DISTINCT FROM NEW.paciente_id
    LIMIT 1;

    IF FOUND THEN
      SELECT COALESCE(NULLIF(nome, ''), 'Cuidadora') INTO nome_cuidadora FROM public.cuidadoras WHERE id = NEW.cuidadora_noturno_id;
      SELECT COALESCE(NULLIF(nome, ''), 'outro paciente') INTO nome_outro_pac FROM public.pacientes WHERE id = conflito.paciente_id;
      RAISE EXCEPTION '% já está escalada (noturno) para "%" em %. Escolha outra cuidadora ou outro turno.',
        COALESCE(nome_cuidadora, 'Cuidadora'), COALESCE(nome_outro_pac, 'outro paciente'), data_fmt
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_atendimentos_bloqueio_conflito ON public.atendimentos;
CREATE TRIGGER trg_atendimentos_bloqueio_conflito
  BEFORE INSERT OR UPDATE ON public.atendimentos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_bloqueio_conflito_escala();

-- ── 4. bloqueio-atendimento-status-invalido ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_bloqueio_atendimento_status_invalido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  data_fmt text;
  hoje_fmt text;
  pac record;
  cuid record;
  corte text;
  rotulo text;
BEGIN
  IF COALESCE(NEW.estado, '') = 'cancelado' OR NEW.data IS NULL THEN
    RETURN NEW;
  END IF;

  data_fmt := to_char(NEW.data AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  hoje_fmt := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD');

  IF public.pb_nonempty(NEW.paciente_id) THEN
    SELECT nome, status, data_saida INTO pac FROM public.pacientes WHERE id = NEW.paciente_id;
    IF FOUND AND public.pb_nonempty(pac.status) AND pac.status <> 'ativo' THEN
      IF pac.status IN ('alta', 'obito') AND pac.data_saida IS NOT NULL THEN
        corte := to_char(pac.data_saida AT TIME ZONE 'UTC', 'YYYY-MM-DD');
        IF data_fmt > corte THEN
          rotulo := CASE WHEN pac.status = 'obito' THEN 'óbito' ELSE 'alta' END;
          RAISE EXCEPTION 'O paciente "%" teve % registrada em % e não pode receber um atendimento em %. Atendimentos até essa data permanecem válidos.',
            COALESCE(NULLIF(pac.nome, ''), 'Paciente'), rotulo, corte, data_fmt USING ERRCODE = 'P0001';
        END IF;
      ELSE
        IF data_fmt > hoje_fmt THEN
          RAISE EXCEPTION 'O paciente "%" está com status "%" e não pode receber um atendimento em data futura (%). Reative o paciente ou escolha outra data.',
            COALESCE(NULLIF(pac.nome, ''), 'Paciente'), pac.status, data_fmt USING ERRCODE = 'P0001';
        END IF;
      END IF;
    END IF;
  END IF;

  IF data_fmt > hoje_fmt THEN
    IF public.pb_nonempty(NEW.cuidadora_diurno_id) THEN
      SELECT nome, status INTO cuid FROM public.cuidadoras WHERE id = NEW.cuidadora_diurno_id;
      IF FOUND AND public.pb_nonempty(cuid.status) AND cuid.status <> 'ativo' THEN
        RAISE EXCEPTION 'A profissional "%" está com status "%" e não pode ser escalada (diurno) para um atendimento futuro em %. Escolha uma profissional ativa.',
          COALESCE(NULLIF(cuid.nome, ''), 'Profissional'), cuid.status, data_fmt USING ERRCODE = 'P0001';
      END IF;
    END IF;
    IF public.pb_nonempty(NEW.cuidadora_noturno_id) THEN
      SELECT nome, status INTO cuid FROM public.cuidadoras WHERE id = NEW.cuidadora_noturno_id;
      IF FOUND AND public.pb_nonempty(cuid.status) AND cuid.status <> 'ativo' THEN
        RAISE EXCEPTION 'A profissional "%" está com status "%" e não pode ser escalada (noturno) para um atendimento futuro em %. Escolha uma profissional ativa.',
          COALESCE(NULLIF(cuid.nome, ''), 'Profissional'), cuid.status, data_fmt USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_atendimentos_status_invalido ON public.atendimentos;
CREATE TRIGGER trg_atendimentos_status_invalido
  BEFORE INSERT OR UPDATE ON public.atendimentos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_bloqueio_atendimento_status_invalido();

-- ── 5. bloqueio-atendimento-pos-fechamento ────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_bloqueio_atendimento_pos_fechamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  mudou boolean := false;
  comp record;
  snap_dados jsonb;
BEGIN
  mudou :=
    (OLD.data IS DISTINCT FROM NEW.data)
    OR (COALESCE(OLD.paciente_id, '') IS DISTINCT FROM COALESCE(NEW.paciente_id, ''))
    OR (COALESCE(OLD.cuidadora_diurno_id, '') IS DISTINCT FROM COALESCE(NEW.cuidadora_diurno_id, ''))
    OR (COALESCE(OLD.cuidadora_noturno_id, '') IS DISTINCT FROM COALESCE(NEW.cuidadora_noturno_id, ''))
    OR (COALESCE(OLD.tipo_diurno, '') IS DISTINCT FROM COALESCE(NEW.tipo_diurno, ''))
    OR (COALESCE(OLD.tipo_noturno, '') IS DISTINCT FROM COALESCE(NEW.tipo_noturno, ''))
    OR (COALESCE(OLD.cuidadora_diurno_titular_id, '') IS DISTINCT FROM COALESCE(NEW.cuidadora_diurno_titular_id, ''))
    OR (COALESCE(OLD.cuidadora_noturno_titular_id, '') IS DISTINCT FROM COALESCE(NEW.cuidadora_noturno_titular_id, ''))
    OR (ROUND(COALESCE(OLD.valor_pago_diurno, 0) * 100) IS DISTINCT FROM ROUND(COALESCE(NEW.valor_pago_diurno, 0) * 100))
    OR (ROUND(COALESCE(OLD.valor_pago_noturno, 0) * 100) IS DISTINCT FROM ROUND(COALESCE(NEW.valor_pago_noturno, 0) * 100))
    OR (ROUND(COALESCE(OLD.faturamento, 0) * 100) IS DISTINCT FROM ROUND(COALESCE(NEW.faturamento, 0) * 100))
    OR (ROUND(COALESCE(OLD.custo_total, 0) * 100) IS DISTINCT FROM ROUND(COALESCE(NEW.custo_total, 0) * 100))
    OR (ROUND(COALESCE(OLD.lucro, 0) * 100) IS DISTINCT FROM ROUND(COALESCE(NEW.lucro, 0) * 100))
    OR (COALESCE(OLD.estado, '') IS DISTINCT FROM COALESCE(NEW.estado, ''));

  IF NOT mudou OR OLD.data IS NULL THEN
    RETURN NEW;
  END IF;

  FOR comp IN
    SELECT c.id
    FROM public.competencias c
    WHERE c.status = 'fechada'
      AND (c.data_inicio AT TIME ZONE 'UTC')::date <= (OLD.data AT TIME ZONE 'UTC')::date
      AND (c.data_fim AT TIME ZONE 'UTC')::date >= (OLD.data AT TIME ZONE 'UTC')::date
  LOOP
    SELECT cs.dados INTO snap_dados
    FROM public.competencia_snapshots cs
    WHERE cs.competencia_id = comp.id
    ORDER BY cs.versao DESC
    LIMIT 1;

    IF snap_dados IS NOT NULL AND snap_dados ? 'atendimentos' THEN
      IF EXISTS (
        SELECT 1
        FROM jsonb_array_elements(snap_dados->'atendimentos') elem
        WHERE elem->>'atendimentoId' = OLD.id
      ) THEN
        RAISE EXCEPTION 'Este atendimento já foi incluído no fechamento financeiro de uma Competência encerrada. Campos com impacto financeiro não podem mais ser alterados diretamente. Reabra a Competência para liberar a edição.'
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_atendimentos_pos_fechamento ON public.atendimentos;
CREATE TRIGGER trg_atendimentos_pos_fechamento
  BEFORE UPDATE ON public.atendimentos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_bloqueio_atendimento_pos_fechamento();

-- ── 6. bloqueio-proposta-duplicada ────────────────────────────────────────────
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

  SELECT p.numero, p.status INTO ativa
  FROM public.propostas p
  WHERE p.estudo_comercial_id = NEW.estudo_comercial_id
    AND COALESCE(p.status, '') NOT IN ('aprovada', 'rejeitada', 'expirada', 'convertida', 'historica')
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'Este Estudo Comercial já possui uma Proposta ativa (%, status "%"). Cada Estudo Comercial tem UMA Proposta ativa: para apresentar valores ou jornadas diferentes ao cliente, adicione Cenários dentro da Proposta existente em vez de criar outra Proposta.',
      COALESCE(NULLIF(ativa.numero, ''), 'sem número'), COALESCE(NULLIF(ativa.status, ''), 'rascunho')
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_propostas_bloqueio_duplicada ON public.propostas;
CREATE TRIGGER trg_propostas_bloqueio_duplicada
  BEFORE INSERT ON public.propostas
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_bloqueio_proposta_duplicada();

-- ── 7. bloqueio-transicao-lead-invalida + restricao agente ICRM ───────────────
CREATE OR REPLACE FUNCTION public.fn_bloqueio_transicao_lead()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  old_st text := COALESCE(OLD.status, '');
  new_st text := COALESCE(NEW.status, '');
  permitido boolean := false;
BEGIN
  -- Restricao do agente ICRM: so pode atualizar o campo observacoes
  IF public.is_agent('ICRM') AND auth.role() <> 'service_role' THEN
    IF (to_jsonb(NEW) - 'observacoes' - 'updated') IS DISTINCT FROM (to_jsonb(OLD) - 'observacoes' - 'updated') THEN
      RAISE EXCEPTION 'Agente ICRM autorizado a alterar apenas o campo observacoes do lead.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF new_st = old_st OR auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF old_st IN ('ganho', 'cancelado') THEN
    RAISE EXCEPTION 'Lead está em estado terminal ("%") e não aceita nenhuma transição de saída (achado GL-003 CRM-BYPASS-001).', old_st
      USING ERRCODE = 'P0001';
  END IF;

  permitido := CASE old_st
    WHEN 'novo_lead'       THEN new_st IN ('contato_inicial', 'estudo_comercial', 'perdido', 'cancelado')
    WHEN 'contato_inicial' THEN new_st IN ('estudo_comercial', 'perdido', 'cancelado')
    WHEN 'estudo_comercial' THEN new_st IN ('proposta_enviada', 'perdido', 'cancelado')
    WHEN 'proposta_enviada' THEN new_st IN ('negociacao', 'ganho', 'perdido', 'cancelado')
    WHEN 'negociacao'      THEN new_st IN ('ganho', 'perdido', 'cancelado')
    WHEN 'perdido'         THEN new_st IN ('negociacao', 'contato_inicial')
    ELSE false
  END;

  IF NOT permitido THEN
    RAISE EXCEPTION 'Transição de status do Lead "%" → "%" não é permitida pelo Pipeline Comercial (achado GL-003 CRM-BYPASS-001).', old_st, new_st
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_leads_bloqueio_transicao ON public.leads;
CREATE TRIGGER trg_leads_bloqueio_transicao
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_bloqueio_transicao_lead();

-- ── 8. objetivo-atendimento-integridade ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_modelo_objetivo_before()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.tipo_conteudo = 'texto_publicado' AND NOT public.pb_nonempty(NEW.texto_singular) THEN
    RAISE EXCEPTION 'texto_singular é obrigatório quando tipo_conteudo = "texto_publicado".' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.tipo_conteudo = 'complemento_estruturado' AND (public.pb_nonempty(NEW.texto_singular) OR public.pb_nonempty(NEW.texto_plural)) THEN
    RAISE EXCEPTION 'Modelos "complemento_estruturado" não podem ter texto_singular/texto_plural preenchidos (o conteúdo vem do Complemento do Lead).'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_modelo_objetivo_after()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'publicado' THEN
    UPDATE public.modelos_objetivo_atendimento
    SET status = 'inativo'
    WHERE codigo = NEW.codigo
      AND status = 'publicado'
      AND id <> NEW.id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_modelos_obj_before ON public.modelos_objetivo_atendimento;
CREATE TRIGGER trg_modelos_obj_before
  BEFORE INSERT OR UPDATE ON public.modelos_objetivo_atendimento
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_modelo_objetivo_before();

DROP TRIGGER IF EXISTS trg_modelos_obj_after ON public.modelos_objetivo_atendimento;
CREATE TRIGGER trg_modelos_obj_after
  AFTER INSERT OR UPDATE ON public.modelos_objetivo_atendimento
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_modelo_objetivo_after();

CREATE OR REPLACE FUNCTION public.fn_lead_objetivo_integridade()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  modelo record;
  tem_modelo boolean := false;
  u_role text;
  u_label text;
  por_preenchido boolean;
  em_preenchido boolean;
  precisa_limpar boolean := false;
  validado_mudou boolean := false;
BEGIN
  IF public.pb_nonempty(NEW.objetivo_atendimento_id) THEN
    SELECT * INTO modelo FROM public.modelos_objetivo_atendimento WHERE id = NEW.objetivo_atendimento_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'objetivo_atendimento_id não corresponde a um modelo de objetivo existente.' USING ERRCODE = 'P0001';
    END IF;
    tem_modelo := true;
    NEW.objetivo_atendimento_versao := modelo.versao;
  ELSE
    tem_modelo := false;
    NEW.objetivo_atendimento_versao := NULL;
  END IF;

  IF NOT tem_modelo OR modelo.tipo_conteudo <> 'complemento_estruturado' THEN
    NEW.objetivo_atendimento_complemento := '';
    NEW.objetivo_atendimento_complemento_validado_por := '';
    NEW.objetivo_atendimento_complemento_validado_em := NULL;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    precisa_limpar :=
      (NOT tem_modelo OR modelo.tipo_conteudo <> 'complemento_estruturado')
      OR (COALESCE(NEW.paciente_nome, '') IS DISTINCT FROM COALESCE(OLD.paciente_nome, ''))
      OR (COALESCE(NEW.objetivo_atendimento_id, '') IS DISTINCT FROM COALESCE(OLD.objetivo_atendimento_id, ''))
      OR (COALESCE(NEW.objetivo_atendimento_complemento, '') IS DISTINCT FROM COALESCE(OLD.objetivo_atendimento_complemento, ''))
      OR (tem_modelo AND COALESCE(NEW.objetivo_atendimento_id, '') = COALESCE(OLD.objetivo_atendimento_id, '') AND COALESCE(modelo.versao, 0) <> COALESCE(OLD.objetivo_atendimento_versao, 0));

    IF precisa_limpar THEN
      NEW.objetivo_atendimento_complemento_validado_por := '';
      NEW.objetivo_atendimento_complemento_validado_em := NULL;
    END IF;
  END IF;

  por_preenchido := public.pb_nonempty(NEW.objetivo_atendimento_complemento_validado_por);
  em_preenchido := NEW.objetivo_atendimento_complemento_validado_em IS NOT NULL;

  IF por_preenchido <> em_preenchido THEN
    RAISE EXCEPTION 'Estado de validação comercial inconsistente: informe autor e data juntos, ou nenhum dos dois.'
      USING ERRCODE = 'P0001';
  END IF;

  IF TG_OP = 'INSERT' THEN
    validado_mudou := por_preenchido OR em_preenchido;
  ELSE
    validado_mudou := (por_preenchido OR em_preenchido) AND (
      COALESCE(NEW.objetivo_atendimento_complemento_validado_por, '') IS DISTINCT FROM COALESCE(OLD.objetivo_atendimento_complemento_validado_por, '')
      OR NEW.objetivo_atendimento_complemento_validado_em IS DISTINCT FROM OLD.objetivo_atendimento_complemento_validado_em
    );
  END IF;

  IF validado_mudou THEN
    u_role := public.current_user_role();
    IF auth.role() <> 'service_role' AND u_role NOT IN ('comercial', 'admin') THEN
      RAISE EXCEPTION 'Validação comercial do Objetivo do Atendimento permitida apenas aos perfis Comercial ou Administrador.'
        USING ERRCODE = '42501';
    END IF;
    IF NOT tem_modelo OR modelo.tipo_conteudo <> 'complemento_estruturado' THEN
      RAISE EXCEPTION 'Validação comercial só é aplicável ao objetivo "Outro objetivo" (complemento estruturado).'
        USING ERRCODE = 'P0001';
    END IF;
    IF NOT public.pb_nonempty(NEW.objetivo_atendimento_complemento) THEN
      RAISE EXCEPTION 'Não é possível validar um complemento vazio ou apenas com espaços.'
        USING ERRCODE = 'P0001';
    END IF;
    SELECT COALESCE(NULLIF(name, ''), NULLIF(email, ''), id, 'desconhecido') INTO u_label
    FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
    NEW.objetivo_atendimento_complemento_validado_por := COALESCE(u_label, 'sistema');
    NEW.objetivo_atendimento_complemento_validado_em := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_leads_objetivo_integridade ON public.leads;
CREATE TRIGGER trg_leads_objetivo_integridade
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_lead_objetivo_integridade();

-- ── 9. academia-integridade-certificado ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_academia_integridade_certificado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid text := public.current_user_id();
  urole text := public.current_user_role();
  evid jsonb;
  total_aulas integer;
  aulas_decl integer;
  concluidas_reais integer;
  av jsonb;
  av_id text;
  melhor_nota numeric;
  soma_notas numeric := 0;
  qtd_avs integer := 0;
  media_real integer;
BEGIN
  IF auth.role() = 'service_role' OR urole = 'admin' THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NULL OR uid IS NULL THEN
    RAISE EXCEPTION 'Certificado exige usuário autenticado.' USING ERRCODE = 'P0001';
  END IF;
  IF NEW.usuario_id IS DISTINCT FROM uid THEN
    RAISE EXCEPTION 'Não é possível emitir certificado em nome de outro usuário.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT public.pb_nonempty(NEW.trilha_id) THEN
    RAISE EXCEPTION 'Certificado sem trilha de origem.' USING ERRCODE = 'P0001';
  END IF;
  IF public.pb_nonempty(NEW.status) AND NEW.status <> 'vigente' THEN
    RAISE EXCEPTION 'Um certificado só pode ser emitido com status vigente.' USING ERRCODE = 'P0001';
  END IF;

  evid := COALESCE(NEW.evidencias, '{}'::jsonb);
  total_aulas := COALESCE((evid->>'total_aulas')::integer, 0);
  aulas_decl := COALESCE((evid->>'aulas_concluidas')::integer, 0);
  IF total_aulas <= 0 OR aulas_decl <= 0 THEN
    RAISE EXCEPTION 'Certificado sem evidência de aulas concluídas.' USING ERRCODE = 'P0001';
  END IF;
  IF aulas_decl > total_aulas THEN
    RAISE EXCEPTION 'Evidência de aulas inconsistente.' USING ERRCODE = 'P0001';
  END IF;

  SELECT count(*) INTO concluidas_reais
  FROM public.academia_progresso
  WHERE usuario_id = NEW.usuario_id
    AND trilha_id = NEW.trilha_id
    AND tipo = 'aula'
    AND status = 'concluido';

  IF concluidas_reais < aulas_decl THEN
    RAISE EXCEPTION 'O progresso registrado não confirma as aulas declaradas neste certificado. Conclua a trilha pela Academia antes de emitir.'
      USING ERRCODE = 'P0001';
  END IF;

  IF NOT (evid ? 'avaliacoes') OR jsonb_typeof(evid->'avaliacoes') <> 'array' OR jsonb_array_length(evid->'avaliacoes') = 0 THEN
    RAISE EXCEPTION 'Certificado sem avaliação aprovada. Aprove a avaliação da trilha antes de emitir.'
      USING ERRCODE = 'P0001';
  END IF;

  FOR av IN SELECT * FROM jsonb_array_elements(evid->'avaliacoes') LOOP
    av_id := av->>'avaliacao_id';
    IF NOT public.pb_nonempty(av_id) THEN
      RAISE EXCEPTION 'Evidência de avaliação sem identificador.' USING ERRCODE = 'P0001';
    END IF;
    SELECT nota INTO melhor_nota
    FROM public.academia_avaliacao_tentativas
    WHERE usuario_id = NEW.usuario_id
      AND avaliacao_id = av_id
      AND aprovado = true
    ORDER BY nota DESC
    LIMIT 1;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A avaliação "%" não tem aprovação registrada no servidor.', av_id USING ERRCODE = 'P0001';
    END IF;
    soma_notas := soma_notas + COALESCE(melhor_nota, 0);
    qtd_avs := qtd_avs + 1;
  END LOOP;

  media_real := ROUND(soma_notas / GREATEST(qtd_avs, 1))::integer;
  IF COALESCE(NEW.nota_final, 0) > media_real + 1 THEN
    RAISE EXCEPTION 'A nota declarada não confere com as avaliações registradas.' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_academia_certificado_integridade ON public.academia_certificados;
CREATE TRIGGER trg_academia_certificado_integridade
  BEFORE INSERT ON public.academia_certificados
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_academia_integridade_certificado();

-- ── 10. academia-progresso-monotonico ─────────────────────────────────────────
ALTER TABLE public.academia_progresso ADD COLUMN IF NOT EXISTS rebaixamento_intencional boolean DEFAULT false;

CREATE OR REPLACE FUNCTION public.fn_academia_progresso_monotonico()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF COALESCE(NEW.rebaixamento_intencional, false) = true THEN
    NEW.rebaixamento_intencional := false;
    RETURN NEW;
  END IF;

  IF OLD.status = 'concluido' AND COALESCE(NEW.status, '') <> 'concluido' THEN
    NEW.status := 'concluido';
  END IF;

  IF COALESCE(NEW.percentual, 0) < COALESCE(OLD.percentual, 0) THEN
    NEW.percentual := OLD.percentual;
  END IF;

  IF OLD.concluido_em IS NOT NULL AND NEW.concluido_em IS NULL THEN
    NEW.concluido_em := OLD.concluido_em;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_academia_progresso_monotonico ON public.academia_progresso;
CREATE TRIGGER trg_academia_progresso_monotonico
  BEFORE UPDATE ON public.academia_progresso
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_academia_progresso_monotonico();

-- ── 11. isa-sessao-concorrencia ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_isa_sessao_concorrencia()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  turn_old integer := COALESCE(OLD.turn_count, 0)::integer;
  turn_new integer := COALESCE(NEW.turn_count, 0)::integer;
  refs_old jsonb;
  refs_new jsonb;
  refs_merged jsonb;
  turns_old jsonb;
  turns_new jsonb;
  turns_merged jsonb;
BEGIN
  -- Garante incremento atomico de versao em toda atualizacao
  NEW.concurrency_version := COALESCE(OLD.concurrency_version, 0) + 1;

  IF NEW.turn_count IS DISTINCT FROM OLD.turn_count THEN
    IF turn_new <= turn_old THEN
      NEW.turn_count := turn_old + 1;
    END IF;
  END IF;

  -- Merge context.referencias (dedup por tipo mantendo maior turno, max 5)
  IF NEW.context IS DISTINCT FROM OLD.context THEN
    refs_old := COALESCE(OLD.context->'referencias', '[]'::jsonb);
    refs_new := COALESCE(NEW.context->'referencias', '[]'::jsonb);
    IF jsonb_typeof(refs_old) = 'array' AND jsonb_typeof(refs_new) = 'array' THEN
      SELECT COALESCE(jsonb_agg(sub.elem ORDER BY COALESCE((sub.elem->>'turno')::int, 0) DESC), '[]'::jsonb)
      INTO refs_merged
      FROM (
        SELECT DISTINCT ON (COALESCE(elem->>'tipo', elem::text)) elem
        FROM (
          SELECT elem FROM jsonb_array_elements(refs_old) elem
          UNION ALL
          SELECT elem FROM jsonb_array_elements(refs_new) elem
        ) all_refs
        ORDER BY COALESCE(elem->>'tipo', elem::text), COALESCE((elem->>'turno')::int, 0) DESC
      ) sub
      LIMIT 5;

      NEW.context := COALESCE(NEW.context, '{}'::jsonb) || jsonb_build_object('referencias', refs_merged);
    END IF;
  END IF;

  -- Merge conversation_memory.turns (max 10 turns)
  IF NEW.conversation_memory IS DISTINCT FROM OLD.conversation_memory THEN
    turns_old := COALESCE(OLD.conversation_memory->'turns', '[]'::jsonb);
    turns_new := COALESCE(NEW.conversation_memory->'turns', '[]'::jsonb);
    IF jsonb_typeof(turns_old) = 'array' AND jsonb_typeof(turns_new) = 'array' THEN
      SELECT COALESCE(jsonb_agg(elem ORDER BY COALESCE((elem->>'turn')::int, 0) ASC), '[]'::jsonb)
      INTO turns_merged
      FROM (
        SELECT elem
        FROM (
          SELECT DISTINCT ON (COALESCE(elem->>'turn', md5(elem::text))) elem
          FROM (
            SELECT elem FROM jsonb_array_elements(turns_old) elem
            UNION ALL
            SELECT elem FROM jsonb_array_elements(turns_new) elem
          ) u
          ORDER BY COALESCE(elem->>'turn', md5(elem::text)), COALESCE((elem->>'turn')::int, 0) DESC
        ) d
        ORDER BY COALESCE((elem->>'turn')::int, 0) DESC
        LIMIT 10
      ) sub;

      NEW.conversation_memory := COALESCE(NEW.conversation_memory, '{}'::jsonb) || jsonb_build_object(
        'turns', turns_merged,
        'sizeBytes', length(turns_merged::text)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_isa_sessao_concorrencia ON public.agent_isa_sessoes;
CREATE TRIGGER trg_isa_sessao_concorrencia
  BEFORE UPDATE ON public.agent_isa_sessoes
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_isa_sessao_concorrencia();

-- ── 12. agent-watcher-cobertura ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_agent_watcher_cobertura()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ev_id text;
BEGIN
  ev_id := NEW.id || ':' || to_char(NEW.updated AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS.MS"Z"');
  INSERT INTO public.agent_fila_analise (
    event_id, correlation_id, actor_id, tipo, payload, status, attempt_count
  ) VALUES (
    ev_id,
    'hook:' || NEW.id || ':' || floor(extract(epoch FROM now()) * 1000)::bigint::text,
    'hook:agent-watcher-cobertura',
    'cobertura_atendimento',
    jsonb_build_object('atendimentoId', NEW.id),
    'pending',
    0
  )
  ON CONFLICT (event_id) DO NOTHING;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_atendimentos_watcher_cobertura ON public.atendimentos;
CREATE TRIGGER trg_atendimentos_watcher_cobertura
  AFTER INSERT OR UPDATE ON public.atendimentos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_agent_watcher_cobertura();

-- ── 13. Alertas automaticos (6 hooks) ─────────────────────────────────────────
-- 13a. alerta-adiantamento-lancado
CREATE OR REPLACE FUNCTION public.fn_alerta_adiantamento_lancado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  nome_cuid text;
BEGIN
  SELECT COALESCE(NULLIF(nome, ''), 'Cuidadora') INTO nome_cuid FROM public.cuidadoras WHERE id = NEW.cuidadora_id;
  INSERT INTO public.alertas (tipo, descricao, status)
  VALUES (
    'adiantamento',
    COALESCE(nome_cuid, 'Cuidadora') || ' - Adiantamento de R$ ' || COALESCE(NEW.valor_adiantamento, 0)::text || ' lançado em ' || COALESCE(to_char(NEW.data AT TIME ZONE 'UTC', 'YYYY-MM-DD'), ''),
    'ativo'
  );
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_adiantamentos_alerta ON public.adiantamentos;
CREATE TRIGGER trg_adiantamentos_alerta
  AFTER INSERT ON public.adiantamentos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_alerta_adiantamento_lancado();

-- 13b. alerta-despesa-recorrente
CREATE OR REPLACE FUNCTION public.fn_alerta_despesa_recorrente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(NEW.recorrente, false) = true THEN
    INSERT INTO public.alertas (tipo, descricao, status)
    VALUES ('despesa_recorrente', 'Despesa recorrente cadastrada: ' || COALESCE(NEW.descricao, ''), 'ativo');
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_despesas_alerta_recorrente ON public.despesas;
CREATE TRIGGER trg_despesas_alerta_recorrente
  AFTER INSERT ON public.despesas
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_alerta_despesa_recorrente();

-- 13c. alerta-margem-baixa
CREATE OR REPLACE FUNCTION public.fn_alerta_margem_baixa()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  fat numeric := COALESCE(NEW.faturamento, 0);
  luc numeric := COALESCE(NEW.lucro, 0);
  margem numeric;
  nome_pac text;
BEGIN
  IF fat <= 0 THEN RETURN NULL; END IF;
  margem := luc / fat;
  IF margem >= 0.20 THEN RETURN NULL; END IF;
  SELECT COALESCE(NULLIF(nome, ''), 'Paciente') INTO nome_pac FROM public.pacientes WHERE id = NEW.paciente_id;
  INSERT INTO public.alertas (tipo, descricao, status)
  VALUES (
    'margem_baixa',
    'Margem baixa de ' || ROUND(margem * 100)::text || '% em ' || COALESCE(to_char(NEW.data AT TIME ZONE 'UTC', 'YYYY-MM-DD'), '') || ' - Paciente: ' || COALESCE(nome_pac, 'Paciente'),
    'ativo'
  );
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_atendimentos_alerta_margem ON public.atendimentos;
CREATE TRIGGER trg_atendimentos_alerta_margem
  AFTER INSERT ON public.atendimentos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_alerta_margem_baixa();

-- 13d. alerta-escala
CREATE OR REPLACE FUNCTION public.fn_alerta_escala()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  data_fmt text;
  nome_pac text;
  desc_gap text;
  conflito record;
  nome_cuid text;
  nome_outro_pac text;
  desc_conf text;
BEGIN
  IF NEW.data IS NULL THEN RETURN NULL; END IF;
  data_fmt := to_char(NEW.data AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  SELECT COALESCE(NULLIF(nome, ''), 'Paciente') INTO nome_pac FROM public.pacientes WHERE id = NEW.paciente_id;
  nome_pac := COALESCE(nome_pac, 'Paciente');
  desc_gap := nome_pac || ' - Plantão sem cuidadora em ' || data_fmt;

  IF NOT public.pb_nonempty(NEW.cuidadora_diurno_id) AND NOT public.pb_nonempty(NEW.cuidadora_noturno_id) THEN
    IF NOT EXISTS (SELECT 1 FROM public.alertas WHERE descricao = desc_gap AND status = 'ativo') THEN
      INSERT INTO public.alertas (tipo, descricao, status) VALUES ('escala_sem_cobertura', desc_gap, 'ativo');
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE public.alertas SET status = 'resolvido' WHERE descricao = desc_gap AND status = 'ativo';
  END IF;

  -- Conflito diurno
  IF public.pb_nonempty(NEW.cuidadora_diurno_id) THEN
    FOR conflito IN
      SELECT a.paciente_id
      FROM public.atendimentos a
      WHERE a.id <> NEW.id
        AND to_char(a.data AT TIME ZONE 'UTC', 'YYYY-MM-DD') = data_fmt
        AND a.cuidadora_diurno_id = NEW.cuidadora_diurno_id
        AND a.paciente_id IS DISTINCT FROM NEW.paciente_id
      LIMIT 5
    LOOP
      SELECT COALESCE(NULLIF(nome, ''), 'Cuidadora') INTO nome_cuid FROM public.cuidadoras WHERE id = NEW.cuidadora_diurno_id;
      SELECT COALESCE(NULLIF(nome, ''), 'Paciente') INTO nome_outro_pac FROM public.pacientes WHERE id = conflito.paciente_id;
      desc_conf := COALESCE(nome_cuid, 'Cuidadora') || ' está escalada (diurno) para "' || nome_pac || '" e "' || COALESCE(nome_outro_pac, 'Paciente') || '" em ' || data_fmt;
      IF NOT EXISTS (SELECT 1 FROM public.alertas WHERE descricao = desc_conf AND status = 'ativo') THEN
        INSERT INTO public.alertas (tipo, descricao, status) VALUES ('escala_conflito_cuidadora', desc_conf, 'ativo');
      END IF;
    END LOOP;
  END IF;

  -- Conflito noturno
  IF public.pb_nonempty(NEW.cuidadora_noturno_id) THEN
    FOR conflito IN
      SELECT a.paciente_id
      FROM public.atendimentos a
      WHERE a.id <> NEW.id
        AND to_char(a.data AT TIME ZONE 'UTC', 'YYYY-MM-DD') = data_fmt
        AND a.cuidadora_noturno_id = NEW.cuidadora_noturno_id
        AND a.paciente_id IS DISTINCT FROM NEW.paciente_id
      LIMIT 5
    LOOP
      SELECT COALESCE(NULLIF(nome, ''), 'Cuidadora') INTO nome_cuid FROM public.cuidadoras WHERE id = NEW.cuidadora_noturno_id;
      SELECT COALESCE(NULLIF(nome, ''), 'Paciente') INTO nome_outro_pac FROM public.pacientes WHERE id = conflito.paciente_id;
      desc_conf := COALESCE(nome_cuid, 'Cuidadora') || ' está escalada (noturno) para "' || nome_pac || '" e "' || COALESCE(nome_outro_pac, 'Paciente') || '" em ' || data_fmt;
      IF NOT EXISTS (SELECT 1 FROM public.alertas WHERE descricao = desc_conf AND status = 'ativo') THEN
        INSERT INTO public.alertas (tipo, descricao, status) VALUES ('escala_conflito_cuidadora', desc_conf, 'ativo');
      END IF;
    END LOOP;
  END IF;

  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_atendimentos_alerta_escala ON public.atendimentos;
CREATE TRIGGER trg_atendimentos_alerta_escala
  AFTER INSERT OR UPDATE ON public.atendimentos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_alerta_escala();

-- 13e. alerta-pagamento-pendente
CREATE OR REPLACE FUNCTION public.fn_alerta_pagamento_pendente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  nome_cuid text;
  saldo numeric;
BEGIN
  SELECT COALESCE(NULLIF(nome, ''), 'Cuidadora') INTO nome_cuid FROM public.cuidadoras WHERE id = NEW.cuidadora_id;
  nome_cuid := COALESCE(nome_cuid, 'Cuidadora');

  IF TG_OP = 'INSERT' AND NEW.status = 'pendente' THEN
    saldo := COALESCE(NEW.saldo_pagar, COALESCE(NEW.total_atendimentos, 0) - COALESCE(NEW.total_pago, 0));
    INSERT INTO public.alertas (tipo, descricao, status)
    VALUES (
      'pagamento_cuidadora',
      nome_cuid || ' - Pagamento pendente de R$ ' || saldo::text || ' referente a ' || COALESCE(NEW.mes, ''),
      'ativo'
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'pago' THEN
    UPDATE public.alertas
    SET status = 'resolvido'
    WHERE tipo = 'pagamento_cuidadora'
      AND status = 'ativo'
      AND descricao LIKE nome_cuid || ' - Pagamento pendente%'
      AND descricao LIKE '% referente a ' || COALESCE(NEW.mes, '');
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_pagamentos_alerta ON public.pagamentos_cuidadoras;
CREATE TRIGGER trg_pagamentos_alerta
  AFTER INSERT OR UPDATE ON public.pagamentos_cuidadoras
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_alerta_pagamento_pendente();

-- 13f. alerta-recebimento-vencido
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
  saldo := COALESCE(NEW.saldo_receber, NEW.valor_faturado, 0);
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

DROP TRIGGER IF EXISTS trg_recebimentos_alerta_vencido ON public.recebimentos_clientes;
CREATE TRIGGER trg_recebimentos_alerta_vencido
  AFTER INSERT ON public.recebimentos_clientes
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_alerta_recebimento_vencido();

-- ── 14. Funcoes de Cron (agent_trigger_iesc + reconciliar_ativacao_contrato) ──
CREATE OR REPLACE FUNCTION public.fn_cron_agent_trigger_iesc()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  data_alvo text := to_char((now() AT TIME ZONE 'UTC') + interval '1 day', 'YYYY-MM-DD');
  pac record;
  ev_id text;
BEGIN
  FOR pac IN SELECT id FROM public.pacientes WHERE status = 'ativo' LIMIT 5000 LOOP
    ev_id := pac.id || ':' || data_alvo;
    INSERT INTO public.agent_gatilho_iesc (
      event_id, paciente_id, data_alvo, correlation_id, actor_id, status, attempt_count
    ) VALUES (
      ev_id,
      pac.id,
      data_alvo,
      'hook:' || ev_id || ':' || floor(extract(epoch FROM now()) * 1000)::bigint::text,
      'hook:agent-trigger-iesc',
      'pending',
      0
    )
    ON CONFLICT (event_id) DO NOTHING;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_cron_reconciliar_ativacao_contrato(janela_minutos integer DEFAULT 5)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  corte timestamptz := now() - make_interval(mins => janela_minutos);
  ctr record;
BEGIN
  FOR ctr IN
    SELECT id
    FROM public.contratos
    WHERE status = 'vigente'
      AND origem_execucao = 'workflow'
      AND workflow_id = 'ATIVACAO_CONTRATO'
      AND updated < corte
    LIMIT 200
  LOOP
    IF NOT EXISTS (SELECT 1 FROM public.planos_assistenciais WHERE contrato_id = ctr.id) THEN
      UPDATE public.contratos
      SET status = 'assinado', workflow_id = '', origem_execucao = ''
      WHERE id = ctr.id;
    END IF;
  END LOOP;
END;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('agent_trigger_iesc') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'agent_trigger_iesc');
    PERFORM cron.schedule('agent_trigger_iesc', '0 3 * * *', 'SELECT public.fn_cron_agent_trigger_iesc();');

    PERFORM cron.unschedule('reconciliar_ativacao_contrato') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'reconciliar_ativacao_contrato');
    PERFORM cron.schedule('reconciliar_ativacao_contrato', '*/2 * * * *', 'SELECT public.fn_cron_reconciliar_ativacao_contrato(5);');
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Agendamento pg_cron ignorado: %', SQLERRM;
END $$;

-- ── 15. Publicacao Realtime (Supabase Realtime) ───────────────────────────────
DO $$
DECLARE
  tbl text;
  tabelas text[] := ARRAY[
    'alertas', 'atendimentos', 'pacientes', 'cuidadoras',
    'pagamentos_cuidadoras', 'recebimentos_clientes', 'contratos',
    'propostas', 'leads', 'agent_fila_analise', 'agent_decisoes_cobertura',
    'agent_gatilho_iesc', 'agent_isa_sessoes', 'system_settings',
    'organization_settings', 'user_preferences'
  ];
BEGIN
  FOREACH tbl IN ARRAY tabelas LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;
