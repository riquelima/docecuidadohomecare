-- 0002_schema_tables.sql
-- Schema completo das 94 colecoes do Salutis Care OS.

CREATE TABLE IF NOT EXISTS public."users" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "auth_uid" uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  "email" text DEFAULT '',
  "emailVisibility" boolean NOT NULL DEFAULT false,
  "verified" boolean NOT NULL DEFAULT false,
  "name" text DEFAULT '',
  "avatar" text DEFAULT '',
  "role" text DEFAULT '',
  "cpf" text DEFAULT '',
  "cargo" text DEFAULT '',
  "celular" text DEFAULT '',
  "preferences" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."pacientes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "valor_diario" double precision,
  "status" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "data_criacao" timestamptz DEFAULT now(),
  "data_entrada" timestamptz,
  "data_saida" timestamptz,
  "data_inicio_contrato" timestamptz,
  "data_fim_contrato" timestamptz,
  "forma_cobranca" text DEFAULT '',
  "valor_contrato_mensal" double precision,
  "dias_semana_personalizado" jsonb DEFAULT '[]'::jsonb,
  "turno_personalizado" text DEFAULT '',
  "horas_contratadas" double precision,
  "responsavel_financeiro" text DEFAULT '',
  "dia_faturamento" double precision,
  "dia_vencimento" double precision,
  "percentual_imposto" double precision,
  "cpf" text DEFAULT '',
  "telefone" text DEFAULT '',
  "email" text DEFAULT '',
  "endereco" text DEFAULT '',
  "tipo_atendimento" text DEFAULT '',
  "escala_personalizada" text DEFAULT '',
  "tipo_cobranca" text DEFAULT '',
  "valor_quinzenal" double precision,
  "valor_semanal" double precision,
  "valor_hora" double precision,
  "valor_plantao_diurno" double precision,
  "valor_plantao_noturno" double precision,
  "valor_plantao_24h" double precision,
  "valor_pacote_total" double precision,
  "pacote_data_inicio" timestamptz,
  "pacote_data_fim" timestamptz,
  "cobranca_auto_pos_plantao" boolean NOT NULL DEFAULT false,
  "dia_fechamento" double precision,
  "regra_cobranca_personalizada" text DEFAULT '',
  "data_nascimento" timestamptz,
  "sexo" text DEFAULT '',
  "diagnostico" text DEFAULT '',
  "cpf_responsavel" text DEFAULT '',
  "telefone_responsavel" text DEFAULT '',
  "whatsapp_responsavel" text DEFAULT '',
  "email_responsavel" text DEFAULT '',
  "parentesco_responsavel" text DEFAULT '',
  "numero_contrato" text DEFAULT '',
  "status_contrato" text DEFAULT '',
  "data_assinatura" timestamptz,
  "inicio_vigencia" timestamptz,
  "fim_vigencia" timestamptz,
  "equipamentos_locados" text DEFAULT '',
  "historico_alteracoes" text DEFAULT '',
  "cep" text DEFAULT '',
  "numero" text DEFAULT '',
  "complemento" text DEFAULT '',
  "cidade" text DEFAULT '',
  "uf" text DEFAULT '',
  "estado_operacional" text DEFAULT '',
  "cliente_id" text DEFAULT '',
  "parentesco_cliente" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "codigo" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."cuidadoras" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "tipo_contrato" text DEFAULT '',
  "valor_diario" double precision,
  "observacoes" text DEFAULT '',
  "status" text DEFAULT '',
  "data_criacao" timestamptz DEFAULT now(),
  "data_entrada" timestamptz,
  "data_saida" timestamptz,
  "percentual_encargos" double precision,
  "cpf" text DEFAULT '',
  "telefone" text DEFAULT '',
  "email" text DEFAULT '',
  "endereco" text DEFAULT '',
  "data_nascimento" timestamptz,
  "sexo" text DEFAULT '',
  "escolaridade" text DEFAULT '',
  "profissao" text DEFAULT '',
  "numero_conselho" text DEFAULT '',
  "cep" text DEFAULT '',
  "numero" text DEFAULT '',
  "complemento" text DEFAULT '',
  "cidade" text DEFAULT '',
  "uf" text DEFAULT '',
  "tipo_conselho" text DEFAULT '',
  "especialidade" text DEFAULT '',
  "disponibilidade" text DEFAULT '',
  "valor_plantao" double precision,
  "classificacao_escala" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."alertas" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "tipo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "status" text DEFAULT '',
  "data_criacao" timestamptz DEFAULT now(),
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."atendimentos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "data" timestamptz,
  "semana" double precision,
  "paciente_id" text,
  "custo_total" double precision,
  "faturamento" double precision,
  "lucro" double precision,
  "data_criacao" timestamptz DEFAULT now(),
  "vinculo_diurno_id" text,
  "vinculo_noturno_id" text,
  "origem" text DEFAULT '',
  "plano_assistencial_id" text,
  "plano_item_id" text,
  "espera_diurno" boolean NOT NULL DEFAULT false,
  "espera_noturno" boolean NOT NULL DEFAULT false,
  "espera_parcial" boolean NOT NULL DEFAULT false,
  "cuidadora_diurno_id" text,
  "observacoes_diurno" text DEFAULT '',
  "cuidadora_noturno_id" text,
  "observacoes_noturno" text DEFAULT '',
  "tipo_diurno" text DEFAULT '',
  "tipo_noturno" text DEFAULT '',
  "cuidadora_diurno_titular_id" text,
  "cuidadora_noturno_titular_id" text,
  "valor_pago_diurno" double precision,
  "valor_pago_noturno" double precision,
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "estado" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."adiantamentos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "data" timestamptz,
  "semana" double precision,
  "cuidadora_id" text,
  "valor_adiantamento" double precision,
  "salario_atendimentos" double precision,
  "a_receber" double precision,
  "data_criacao" timestamptz DEFAULT now(),
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."pagamentos_cuidadoras" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "cuidadora_id" text,
  "mes" text DEFAULT '',
  "total_atendimentos" double precision,
  "total_adiantado" double precision,
  "total_pago" double precision,
  "saldo_pagar" double precision,
  "status" text DEFAULT '',
  "data_criacao" timestamptz DEFAULT now(),
  "competencia_id" text,
  "snapshot_id" text,
  "snapshot_versao" double precision,
  "gerado_por" text DEFAULT '',
  "origem_geracao" text DEFAULT '',
  "vigente" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."recebimentos_clientes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "paciente_id" text,
  "mes" text DEFAULT '',
  "saldo_receber" double precision,
  "status" text DEFAULT '',
  "data_vencimento" timestamptz,
  "data_criacao" timestamptz DEFAULT now(),
  "total_plantoes" double precision,
  "valor_receber" double precision,
  "total_recebido" double precision,
  "descricao" text DEFAULT '',
  "tipo_cobranca" text DEFAULT '',
  "competencia_id" text,
  "snapshot_id" text,
  "snapshot_versao" double precision,
  "contrato_id" text,
  "gerado_por" text DEFAULT '',
  "origem_geracao" text DEFAULT '',
  "vigente" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."profissional_clientes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "profissional_id" text,
  "paciente_id" text,
  "valor_diurno" double precision,
  "valor_noturno" double precision,
  "valor_plantao" double precision,
  "percentual_encargos" double precision,
  "tipo_pagamento" text DEFAULT '',
  "data_inicio" timestamptz,
  "data_fim" timestamptz,
  "ativo" boolean NOT NULL DEFAULT false,
  "observacoes" text DEFAULT '',
  "data_criacao" timestamptz DEFAULT now(),
  "tipo_atendimento" text DEFAULT '',
  "escala" text DEFAULT '',
  "turno" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."centros_custo" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "origem" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."contratos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "paciente_id" text,
  "cliente_pagador" text DEFAULT '',
  "numero" text DEFAULT '',
  "vigencia_inicio" timestamptz,
  "vigencia_fim" timestamptz,
  "status" text DEFAULT '',
  "centro_custo_id" text,
  "origem" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "valor_mensal" double precision,
  "valor_diario" double precision,
  "forma_cobranca" text DEFAULT '',
  "dia_vencimento" double precision,
  "tipo_servico" text DEFAULT '',
  "carga_horaria" text DEFAULT '',
  "plantoes_mes" double precision,
  "profissional_responsavel" text DEFAULT '',
  "cpf_responsavel_financeiro" text DEFAULT '',
  "cliente_id" text DEFAULT '',
  "proposta_id" text,
  "estudo_comercial_id" text,
  "lead_id" text DEFAULT '',
  "base_calculo" text DEFAULT '',
  "valor_fixo" double precision,
  "ciclo" text DEFAULT '',
  "canal_envio" text DEFAULT '',
  "data_envio" timestamptz,
  "enviado_por" text DEFAULT '',
  "data_assinatura" timestamptz,
  "forma_assinatura" text DEFAULT '',
  "assinado_por" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "status_contratual" text DEFAULT '',
  "decision_id" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."competencias" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "tipo" text DEFAULT '',
  "label" text DEFAULT '',
  "data_inicio" timestamptz,
  "data_fim" timestamptz,
  "status" text DEFAULT '',
  "centro_custo_id" text,
  "origem" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "historico_estados" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."config_faturamento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "contrato_id" text,
  "base_calculo" text DEFAULT '',
  "ciclo" text DEFAULT '',
  "gatilho_data" text DEFAULT '',
  "dia_do_mes" double precision,
  "dia_da_semana" text DEFAULT '',
  "nesimo_dia_util" double precision,
  "dia_emissao" double precision,
  "dia_vencimento" double precision,
  "competencia_vencimento" text DEFAULT '',
  "regime" text DEFAULT '',
  "valor_fixo" double precision,
  "entrada_percentual" double precision,
  "pro_rata_inicio" boolean NOT NULL DEFAULT false,
  "num_ciclos" double precision,
  "considera_feriado" boolean NOT NULL DEFAULT false,
  "vigencia_inicio" timestamptz,
  "vigencia_fim" timestamptz,
  "ativo" boolean NOT NULL DEFAULT false,
  "centro_custo_id" text,
  "origem" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."config_pagamento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "profissional_id" text,
  "base_calculo" text DEFAULT '',
  "ciclo" text DEFAULT '',
  "gatilho_data" text DEFAULT '',
  "dia_do_mes" double precision,
  "dia_da_semana" text DEFAULT '',
  "nesimo_dia_util" double precision,
  "forma_calculo" text DEFAULT '',
  "valor_fixo" double precision,
  "considera_feriado" boolean NOT NULL DEFAULT false,
  "vigencia_inicio" timestamptz,
  "vigencia_fim" timestamptz,
  "ativo" boolean NOT NULL DEFAULT false,
  "centro_custo_id" text,
  "origem" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."propostas" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "numero_proposta" text DEFAULT '',
  "data_emissao" timestamptz,
  "validade" timestamptz,
  "cliente" text DEFAULT '',
  "paciente" text DEFAULT '',
  "paciente_id" text,
  "status" text DEFAULT '',
  "valor_total" double precision,
  "observacoes" text DEFAULT '',
  "versao" double precision,
  "origem" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "contrato_id" text,
  "responsavel_financeiro" text DEFAULT '',
  "telefone_financeiro" text DEFAULT '',
  "email_financeiro" text DEFAULT '',
  "inicio_previsto_atendimento" timestamptz,
  "valor_equipamentos" double precision,
  "valor_insumos" double precision,
  "valor_implantacao" double precision,
  "data_conversao" timestamptz,
  "plano_assistencial_id" text,
  "tipo_precificacao" text DEFAULT '',
  "valor_plantao" double precision,
  "periodicidade" text DEFAULT '',
  "ciclo" text DEFAULT '',
  "data_inicio_periodo" timestamptz,
  "data_fim_periodo" timestamptz,
  "dias_selecionados" jsonb,
  "quantidade_personalizada" double precision,
  "exibir_memoria_calculo" boolean NOT NULL DEFAULT false,
  "quantidade_plantoes" double precision,
  "valor_mensal" double precision,
  "valor_por_periodo" double precision,
  "valor_por_ciclo" double precision,
  "memoria_calculo" jsonb,
  "observacoes_precificacao" jsonb,
  "configuracao_comercial" jsonb,
  "estudo_comercial_id" text,
  "estudo_versao" double precision,
  "lead_id" text DEFAULT '',
  "cliente_id" text DEFAULT '',
  "simulacao_id" text,
  "tipo_atendimento" text DEFAULT '',
  "snapshot_comercial" jsonb,
  "workflow_etapa" text DEFAULT '',
  "workflow_erro" text DEFAULT '',
  "workflow_origem_id" text DEFAULT '',
  "workflow_iniciado_em" timestamptz,
  "workflow_travado_em" timestamptz,
  "workflow_payload" jsonb,
  "canal_envio" text DEFAULT '',
  "data_envio" timestamptz,
  "enviado_por" text DEFAULT '',
  "data_aceite" timestamptz,
  "forma_aceite" text DEFAULT '',
  "aceite_por" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "status_comercial" text DEFAULT '',
  "decision_id" text DEFAULT '',
  "desconto_percentual" double precision,
  "imposto_percentual" double precision,
  "subtotal_comercial" double precision,
  "valor_desconto" double precision,
  "subtotal_liquido_comercial" double precision,
  "valor_imposto" double precision,
  "valor_total_comercial" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."proposta_itens" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "proposta_id" text,
  "tipo_item" text DEFAULT '',
  "descricao" text DEFAULT '',
  "quantidade" double precision,
  "valor_unitario" double precision,
  "valor_total" double precision,
  "observacoes" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."planos_assistenciais" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "contrato_id" text,
  "paciente_id" text,
  "versao" double precision,
  "status" text DEFAULT '',
  "vigencia_inicio" timestamptz,
  "vigencia_fim" timestamptz,
  "grau_complexidade" text DEFAULT '',
  "criticidade" text DEFAULT '',
  "prioridade" text DEFAULT '',
  "requisitos_assistenciais" jsonb DEFAULT '[]'::jsonb,
  "observacoes" text DEFAULT '',
  "origem" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "estado_plano" text DEFAULT '',
  "tipo_atendimento" text DEFAULT '',
  "escala" text DEFAULT '',
  "carga_horaria" text DEFAULT '',
  "profissionais_necessarios" double precision,
  "equipamentos" text DEFAULT '',
  "insumos" text DEFAULT '',
  "observacoes_clinicas" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."plano_itens" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "plano_assistencial_id" text,
  "natureza" text DEFAULT '',
  "modalidade" text DEFAULT '',
  "servico" text DEFAULT '',
  "recurso" text DEFAULT '',
  "descricao" text DEFAULT '',
  "perfil_profissional_requerido" text DEFAULT '',
  "frequencia" text DEFAULT '',
  "intervalo_dias" double precision,
  "dias_semana" jsonb DEFAULT '[]'::jsonb,
  "turno" text DEFAULT '',
  "carga_horaria" double precision,
  "quantidade_profissionais" double precision,
  "observacoes" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."historico_pagamentos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "pagamento_id" text,
  "cuidadora_id" text,
  "mes" text DEFAULT '',
  "valor_pagamento" double precision,
  "data_pagamento" timestamptz,
  "metodo_pagamento" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "data_criacao" timestamptz DEFAULT now(),
  "competencia_id" text,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."despesas" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "data" timestamptz,
  "categoria" text DEFAULT '',
  "descricao" text DEFAULT '',
  "valor" double precision,
  "forma_pagamento" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "recorrente" boolean NOT NULL DEFAULT false,
  "dia_vencimento_recorrente" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."documentos_cuidadoras" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "cuidadora_id" text,
  "tipo_documento" text DEFAULT '',
  "data_emissao" timestamptz,
  "data_vencimento" timestamptz,
  "observacoes" text DEFAULT '',
  "arquivo" jsonb DEFAULT '[]'::jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."reajustes_contratos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "paciente_id" text,
  "data_reajuste" timestamptz,
  "valor_anterior" double precision,
  "valor_novo" double precision,
  "observacoes" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."escalas_padrao" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "paciente_id" text,
  "diurno_modo" text DEFAULT '',
  "diurno_cuidadoras" jsonb DEFAULT '[]'::jsonb,
  "diurno_mapa" jsonb,
  "noturno_modo" text DEFAULT '',
  "noturno_cuidadoras" jsonb DEFAULT '[]'::jsonb,
  "noturno_mapa" jsonb,
  "observacoes" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."pendencias_operacionais" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "titulo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "categoria" text DEFAULT '',
  "severidade" text DEFAULT '',
  "origem" text DEFAULT '',
  "entidade_tipo" text DEFAULT '',
  "entidade_id" text DEFAULT '',
  "rota" text DEFAULT '',
  "rota_label" text DEFAULT '',
  "responsavel" text DEFAULT '',
  "status" text DEFAULT '',
  "data_resolucao" timestamptz,
  "observacoes" text DEFAULT '',
  "chave_dedup" text DEFAULT '',
  "historico_status" jsonb,
  "count_afetados" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."eventos_assistenciais" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "paciente_id" text,
  "contrato_id" text,
  "plano_id" text,
  "tipo" text DEFAULT '',
  "titulo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "frequencia_qtd" double precision,
  "frequencia_periodo" text DEFAULT '',
  "profissional_nome" text DEFAULT '',
  "valor_sessao" double precision,
  "data_inicio" timestamptz,
  "data_fim" timestamptz,
  "status" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agenda_eventos_assistenciais" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "evento_id" text,
  "paciente_id" text,
  "data_hora" timestamptz,
  "duracao_minutos" double precision,
  "profissional_nome" text DEFAULT '',
  "status" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "valor_cobrado" double precision,
  "data_realizacao" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."templates" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "descricao" text DEFAULT '',
  "categoria" text DEFAULT '',
  "placeholders_usados" jsonb,
  "ativo" boolean NOT NULL DEFAULT false,
  "versao" double precision,
  "conteudo" text DEFAULT '',
  "categoria_id" text DEFAULT '',
  "layout_id" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."documentos_gerados" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "template_id" text,
  "titulo" text DEFAULT '',
  "dados_snapshot" jsonb,
  "status" text DEFAULT '',
  "paciente_id" text,
  "profissional_id" text,
  "contrato_id" text,
  "versao" double precision,
  "versao_template" double precision,
  "data_versao_template" timestamptz,
  "template_nome_snapshot" text DEFAULT '',
  "conteudo_gerado" text DEFAULT '',
  "template_content_snapshot" text DEFAULT '',
  "gerado_por" text DEFAULT '',
  "documento_logico_id" text,
  "estado_anterior_workflow" text DEFAULT '',
  "categoria_documento" text DEFAULT '',
  "codigo_template_sdp" text DEFAULT '',
  "proposta_id" text,
  "aditivo_id" text,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."doc_historico" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "documento_id" text,
  "acao" text DEFAULT '',
  "descricao" text DEFAULT '',
  "conteudo_anterior" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."template_versoes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "template_id" text,
  "versao" double precision,
  "nome_snapshot" text DEFAULT '',
  "conteudo" text DEFAULT '',
  "placeholders_usados" jsonb,
  "motivo" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."turnos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "ordem" double precision,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "tipo" text DEFAULT '',
  "hora_inicio" text DEFAULT '',
  "hora_fim" text DEFAULT '',
  "duracao_horas" double precision,
  "permite_fracionamento" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."tipos_atendimento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "ordem" double precision,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "permite_personalizacao" boolean NOT NULL DEFAULT false,
  "dias_semana" jsonb,
  "turnos_ids" jsonb DEFAULT '[]'::jsonb,
  "atualizado_por" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."tipos_escala" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "ordem" double precision,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "versao" text DEFAULT '',
  "vigencia_inicio" timestamptz,
  "vigencia_fim" timestamptz,
  "repeticao" text DEFAULT '',
  "dias_trabalho" double precision,
  "dias_descanso" double precision,
  "horas_turno" double precision,
  "regras_extras" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."regras_escala" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "ordem" double precision,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "versao" text DEFAULT '',
  "vigencia_inicio" timestamptz,
  "vigencia_fim" timestamptz,
  "tipo_atendimento_id" text,
  "tipo_escala_id" text,
  "turnos_ids" jsonb DEFAULT '[]'::jsonb,
  "dias_semana" jsonb,
  "min_profissionais" double precision,
  "max_profissionais" double precision,
  "cobertura_obrigatoria" boolean NOT NULL DEFAULT false,
  "prioridade" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."estados_paciente" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "permite_gerar_escala" boolean NOT NULL DEFAULT false,
  "permite_documentos" boolean NOT NULL DEFAULT false,
  "permite_faturamento" boolean NOT NULL DEFAULT false,
  "permite_pagamentos" boolean NOT NULL DEFAULT false,
  "permite_alertas" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."estados_contrato" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "permite_faturamento" boolean NOT NULL DEFAULT false,
  "permite_novos_atendimentos" boolean NOT NULL DEFAULT false,
  "permite_alteracoes" boolean NOT NULL DEFAULT false,
  "permite_consulta" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."estados_plano_assistencial" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "permite_gerar_escala" boolean NOT NULL DEFAULT false,
  "permite_alteracoes" boolean NOT NULL DEFAULT false,
  "permite_consulta" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."estados_escala" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "permite_modificacao" boolean NOT NULL DEFAULT false,
  "permite_geracao_automatica" boolean NOT NULL DEFAULT false,
  "permite_cancelamento" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."estados_atendimento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "codigo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "cor" text DEFAULT '',
  "icone" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "permite_edicao" boolean NOT NULL DEFAULT false,
  "permite_cancelamento" boolean NOT NULL DEFAULT false,
  "gera_cobranca" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."competencia_snapshots" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "competencia_id" text,
  "tipo" text DEFAULT '',
  "versao" double precision,
  "periodo_inicio" timestamptz,
  "periodo_fim" timestamptz,
  "status_competencia_no_momento" text DEFAULT '',
  "gerado_por" text DEFAULT '',
  "origem" text DEFAULT '',
  "dados" jsonb,
  "hash" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."estudos_comerciais" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "numero_estudo" text DEFAULT '',
  "versao" double precision,
  "vigente" boolean NOT NULL DEFAULT false,
  "status" text DEFAULT '',
  "origem" text DEFAULT '',
  "lead_referencia" jsonb,
  "paciente_nome_referencia" text DEFAULT '',
  "cidade" text DEFAULT '',
  "responsavel_referencia" jsonb,
  "avaliacao_inicial" jsonb,
  "plano_assistencial_estudo" jsonb,
  "simulacoes" jsonb,
  "cenario_escolhido_index" double precision,
  "pricing_atual" jsonb,
  "memoria_calculo" jsonb,
  "observacoes" text DEFAULT '',
  "documentos" jsonb,
  "responsavel_atual" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "timeline" jsonb,
  "lead_id" text,
  "cliente_id" text DEFAULT '',
  "paciente_idade" double precision,
  "paciente_sexo" text DEFAULT '',
  "paciente_data_nascimento" timestamptz,
  "paciente_telefone" text DEFAULT '',
  "paciente_endereco" text DEFAULT '',
  "paciente_estado" text DEFAULT '',
  "paciente_cep" text DEFAULT '',
  "paciente_bairro" text DEFAULT '',
  "paciente_complemento" text DEFAULT '',
  "paciente_ponto_referencia" text DEFAULT '',
  "paciente_cidade" text DEFAULT '',
  "hipotese_diagnostica" text DEFAULT '',
  "mobilidade" text DEFAULT '',
  "cognicao" text DEFAULT '',
  "condicoes" jsonb,
  "equipamentos" jsonb,
  "riscos" jsonb,
  "medicamentos" jsonb,
  "cuidados_especiais" text DEFAULT '',
  "rotina_paciente" text DEFAULT '',
  "ambiente_domiciliar" text DEFAULT '',
  "observacoes_clinicas" text DEFAULT '',
  "data_prevista_inicio" timestamptz,
  "urgencia" text DEFAULT '',
  "preferencias_familiares" text DEFAULT '',
  "tipo_atendimento" text DEFAULT '',
  "visita_tecnica_id" text,
  "avaliacao_tecnica_status" text DEFAULT '',
  "avaliacao_tecnica_tipo_atendimento" text DEFAULT '',
  "avaliacao_tecnica_complexidade" text DEFAULT '',
  "avaliacao_tecnica_escala" text DEFAULT '',
  "avaliacao_tecnica_profissionais_necessarios" double precision,
  "avaliacao_tecnica_carga_horaria" text DEFAULT '',
  "avaliacao_tecnica_servicos_adicionais" text DEFAULT '',
  "avaliacao_tecnica_equipamentos" text DEFAULT '',
  "avaliacao_tecnica_insumos" text DEFAULT '',
  "avaliacao_tecnica_observacoes_clinicas" text DEFAULT '',
  "avaliacao_tecnica_workflow_id" text DEFAULT '',
  "avaliacao_tecnica_origem_execucao" text DEFAULT '',
  "avaliacao_tecnica_executado_por" text DEFAULT '',
  "avaliacao_tecnica_executado_em" timestamptz,
  "avaliacao_tecnica_concluida" boolean NOT NULL DEFAULT false,
  "avaliacao_tecnica_data_conclusao" timestamptz,
  "avaliacao_tecnica_avaliado_por" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."leads" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "codigo" text DEFAULT '',
  "nome" text DEFAULT '',
  "telefone" text DEFAULT '',
  "whatsapp" text DEFAULT '',
  "email" text DEFAULT '',
  "cidade" text DEFAULT '',
  "estado" text DEFAULT '',
  "origem" text DEFAULT '',
  "responsavel_id" text DEFAULT '',
  "status" text DEFAULT '',
  "temperatura" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "tags" jsonb,
  "data_primeiro_contato" timestamptz,
  "data_ultimo_contato" timestamptz,
  "proximo_followup" timestamptz,
  "estudo_comercial_id" text,
  "timeline" jsonb,
  "bairro" text DEFAULT '',
  "campanha" text DEFAULT '',
  "cliente_id" text DEFAULT '',
  "responsavel_nome" text DEFAULT '',
  "responsavel_cpf" text DEFAULT '',
  "responsavel_parentesco" text DEFAULT '',
  "responsavel_telefone" text DEFAULT '',
  "responsavel_whatsapp" text DEFAULT '',
  "responsavel_email" text DEFAULT '',
  "endereco_cep" text DEFAULT '',
  "endereco_logradouro" text DEFAULT '',
  "endereco_numero" text DEFAULT '',
  "endereco_complemento" text DEFAULT '',
  "endereco_referencia" text DEFAULT '',
  "paciente_nome" text DEFAULT '',
  "paciente_data_nascimento" timestamptz,
  "paciente_sexo" text DEFAULT '',
  "diagnostico_principal" text DEFAULT '',
  "condicoes_clinicas" jsonb,
  "observacoes_clinicas" text DEFAULT '',
  "previsao_inicio" timestamptz,
  "urgencia" text DEFAULT '',
  "objetivo_atendimento" text DEFAULT '',
  "quem_indicou" text DEFAULT '',
  "concorrente_atual" text DEFAULT '',
  "valor_atualmente_pago" double precision,
  "expectativa_financeira" text DEFAULT '',
  "tipo_atendimento" text DEFAULT '',
  "paciente_altura" double precision,
  "paciente_peso" double precision,
  "objetivo_atendimento_id" text,
  "objetivo_atendimento_versao" double precision,
  "objetivo_atendimento_complemento" text DEFAULT '',
  "objetivo_atendimento_complemento_validado_por" text DEFAULT '',
  "objetivo_atendimento_complemento_validado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."lead_followups" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "lead_id" text,
  "data" timestamptz,
  "responsavel" text DEFAULT '',
  "tipo" text DEFAULT '',
  "resultado" text DEFAULT '',
  "proxima_acao" text DEFAULT '',
  "status" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."leads_catalogos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "tipo" text DEFAULT '',
  "codigo" text DEFAULT '',
  "nome" text DEFAULT '',
  "cor" text DEFAULT '',
  "ordem" double precision,
  "ativo" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."clientes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "codigo" text DEFAULT '',
  "nome" text DEFAULT '',
  "telefone" text DEFAULT '',
  "whatsapp" text DEFAULT '',
  "email" text DEFAULT '',
  "cpf_cnpj" text DEFAULT '',
  "parentesco_paciente" text DEFAULT '',
  "endereco" text DEFAULT '',
  "cidade" text DEFAULT '',
  "estado" text DEFAULT '',
  "cep" text DEFAULT '',
  "bairro" text DEFAULT '',
  "complemento" text DEFAULT '',
  "melhor_horario_contato" text DEFAULT '',
  "responsavel_financeiro" boolean NOT NULL DEFAULT false,
  "observacoes" text DEFAULT '',
  "lead_id" text DEFAULT '',
  "status" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."estudos_comerciais_simulacoes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "estudo_comercial_id" text,
  "indice" double precision,
  "titulo" text DEFAULT '',
  "tipo_atendimento" text DEFAULT '',
  "tipo_precificacao" text DEFAULT '',
  "valor_plantao" double precision,
  "periodicidade" text DEFAULT '',
  "dias_selecionados" jsonb,
  "quantidade_personalizada" double precision,
  "data_inicio_periodo" timestamptz,
  "data_fim_periodo" timestamptz,
  "resultado_pricing" jsonb,
  "memoria_calculo" jsonb,
  "status" text DEFAULT '',
  "aprovado_por" text DEFAULT '',
  "aprovado_em" timestamptz,
  "observacoes" text DEFAULT '',
  "criado_por" text DEFAULT '',
  "favorito" boolean NOT NULL DEFAULT false,
  "versao" double precision,
  "data_versao" timestamptz,
  "motivo_versao" text DEFAULT '',
  "cenario_origem_id" text,
  "tipo_origem" text DEFAULT '',
  "codigo" text DEFAULT '',
  "ordem_apresentacao" double precision,
  "itens_complementares" jsonb,
  "escolhido_pelo_cliente" boolean NOT NULL DEFAULT false,
  "desconto_percentual" double precision,
  "imposto_percentual" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."atividades_comerciais" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "entity_type" text DEFAULT '',
  "entity_id" text DEFAULT '',
  "tipo" text DEFAULT '',
  "data" timestamptz,
  "responsavel" text DEFAULT '',
  "descricao" text DEFAULT '',
  "resultado" text DEFAULT '',
  "proxima_acao" text DEFAULT '',
  "status" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."timeline_events" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "entity_type" text DEFAULT '',
  "entity_id" text DEFAULT '',
  "event_type" text DEFAULT '',
  "actor" text DEFAULT '',
  "payload" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."documentos_arquivos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "tipo_documento" text DEFAULT '',
  "titulo" text DEFAULT '',
  "arquivo" text DEFAULT '',
  "status" text DEFAULT '',
  "versao" double precision,
  "motivo_versao" text DEFAULT '',
  "data_validade" timestamptz,
  "paciente_id" text,
  "profissional_id" text,
  "contrato_id" text,
  "observacoes" text DEFAULT '',
  "assinatura_status" text DEFAULT '',
  "assinatura_provedor" text DEFAULT '',
  "assinatura_referencia_externa" text DEFAULT '',
  "criado_por" text,
  "documento_anterior_id" text,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."documento_vinculos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "documento_colecao" text DEFAULT '',
  "documento_id" text DEFAULT '',
  "entidade_colecao" text DEFAULT '',
  "entidade_id" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."system_settings" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "key" text DEFAULT '',
  "value" jsonb,
  "description" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."profile_preferences" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "role" text DEFAULT '',
  "label" text DEFAULT '',
  "preferences" jsonb,
  "feature_flags" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."settings_audit" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "user_id" text DEFAULT '',
  "user_name" text DEFAULT '',
  "origin" text DEFAULT '',
  "setting_key" text DEFAULT '',
  "role_target" text DEFAULT '',
  "valor_anterior" jsonb,
  "valor_novo" jsonb,
  "device" text DEFAULT '',
  "browser" text DEFAULT '',
  "app_version" text DEFAULT '',
  "session_id" text DEFAULT '',
  "ip_hash" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."company_settings" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "name" text DEFAULT '',
  "logo" text DEFAULT '',
  "phone" text DEFAULT '',
  "email" text DEFAULT '',
  "address" jsonb,
  "schema_version" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."user_preferences" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "user_id" text DEFAULT '',
  "version" double precision,
  "schema_version" text DEFAULT '',
  "theme" jsonb,
  "sidebar" jsonb,
  "menu" jsonb,
  "modules" jsonb,
  "migrated_from" text DEFAULT '',
  "dashboard" jsonb,
  "notifications" jsonb,
  "smart_header" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."organization_settings" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "slug" text DEFAULT '',
  "name" text DEFAULT '',
  "trade_name" text DEFAULT '',
  "logo" text DEFAULT '',
  "phone" text DEFAULT '',
  "email" text DEFAULT '',
  "address" jsonb,
  "document" text DEFAULT '',
  "org_type" text DEFAULT '',
  "active" boolean NOT NULL DEFAULT false,
  "schema_version" text DEFAULT '',
  "site" text DEFAULT '',
  "responsavel_legal" text DEFAULT '',
  "cpf_responsavel_legal" text DEFAULT '',
  "brand_colors" jsonb,
  "brand_typography" jsonb,
  "smart_header_defaults" jsonb,
  "logo_documentos" text DEFAULT '',
  "assinantes_institucionais" jsonb,
  "logo_documentos_arquivo" jsonb DEFAULT '[]'::jsonb,
  "logo_documentos_png" text DEFAULT '',
  "social_instagram" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."categorias_documento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "slug" text DEFAULT '',
  "descricao" text DEFAULT '',
  "icone" text DEFAULT '',
  "cor" text DEFAULT '',
  "ordem" double precision,
  "ativa" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."placeholder_catalog" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "chave" text DEFAULT '',
  "namespace" text DEFAULT '',
  "nome" text DEFAULT '',
  "descricao" text DEFAULT '',
  "tipo" text DEFAULT '',
  "origem" text DEFAULT '',
  "exemplo" text DEFAULT '',
  "categorias_aplicaveis" jsonb,
  "ativo" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."layouts_documento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "descricao" text DEFAULT '',
  "padrao" boolean NOT NULL DEFAULT false,
  "ativo" boolean NOT NULL DEFAULT false,
  "cabecalho" text DEFAULT '',
  "rodape" text DEFAULT '',
  "css_custom" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."contrato_aditivos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "contrato_id" text,
  "numero" text DEFAULT '',
  "motivo" text DEFAULT '',
  "alteracoes" text DEFAULT '',
  "valor_anterior" double precision,
  "valor_novo" double precision,
  "data_vigencia" timestamptz,
  "status" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "plano_assistencial_id" text,
  "origem" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."visitas_tecnicas" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "lead_id" text DEFAULT '',
  "estudo_comercial_id" text,
  "status" text DEFAULT '',
  "data_agendada" timestamptz,
  "horario_agendado" text DEFAULT '',
  "responsavel_id" text DEFAULT '',
  "data_realizacao" timestamptz,
  "endereco_validado" boolean NOT NULL DEFAULT false,
  "condicoes_domicilio" text DEFAULT '',
  "equipamentos_necessarios" text DEFAULT '',
  "necessidades_assistenciais" text DEFAULT '',
  "escala_sugerida" text DEFAULT '',
  "riscos_identificados" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "fotos" jsonb DEFAULT '[]'::jsonb,
  "assinatura" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "tipo_visita" text DEFAULT '',
  "resultado_visita" text DEFAULT '',
  "latitude" double precision,
  "longitude" double precision,
  "insumos_observados" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."contratos_documento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "contrato_id" text,
  "template_id" text,
  "categoria_modelo" text DEFAULT '',
  "subcategoria_modelo" text DEFAULT '',
  "tags_modelo" jsonb,
  "conteudo_html" text DEFAULT '',
  "versao_atual" double precision,
  "clausulas_ids" jsonb,
  "status" text DEFAULT '',
  "data_congelamento" timestamptz,
  "congelado_por" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "manifesto_documento" jsonb,
  "historico_transicoes" jsonb,
  "aprovacoes_internas" jsonb,
  "sdp_template_id" text,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."contratos_documento_versoes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "contrato_documento_id" text,
  "versao" double precision,
  "conteudo_html" text DEFAULT '',
  "resumo_alteracao" text DEFAULT '',
  "clausulas_ids" jsonb,
  "autor" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."componentes_documentais" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "nome" text DEFAULT '',
  "tipo" text DEFAULT '',
  "categoria_id" text,
  "tags" jsonb,
  "descricao" text DEFAULT '',
  "conteudo_html" text DEFAULT '',
  "ativo" boolean NOT NULL DEFAULT false,
  "versao_atual" double precision,
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "codigo" text DEFAULT '',
  "descricao_funcional" text DEFAULT '',
  "conteudo_texto" text DEFAULT '',
  "aplicavel_em" jsonb,
  "obrigatorio" boolean NOT NULL DEFAULT false,
  "depends_on" jsonb,
  "versao_minima_template" double precision,
  "versao_maxima_template" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."componentes_documentais_versoes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "componente_id" text,
  "versao" double precision,
  "conteudo_html" text DEFAULT '',
  "resumo_alteracao" text DEFAULT '',
  "autor" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "origem_execucao" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "executado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."sdp_templates" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "registry_id" text DEFAULT '',
  "codigo" text DEFAULT '',
  "nome" text DEFAULT '',
  "categoria" text DEFAULT '',
  "estado" text DEFAULT '',
  "versao_atual" double precision,
  "versao_dds" text DEFAULT '',
  "arvore" jsonb,
  "componentes" jsonb,
  "placeholders" jsonb,
  "permissoes" jsonb,
  "autor" text DEFAULT '',
  "criado_em" text DEFAULT '',
  "atualizado_em" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."sdp_template_versoes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "template" text,
  "versao" double precision,
  "arvore" jsonb,
  "motivo" text DEFAULT '',
  "autor" text DEFAULT '',
  "data" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."documentos_logicos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "titulo" text DEFAULT '',
  "versao_atual_id" text,
  "tags" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."documento_favoritos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "usuario_id" text,
  "documento_logico_id" text,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."telemetry_events" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "event_name" text DEFAULT '',
  "event_version" text DEFAULT '',
  "occurred_at" timestamptz,
  "module" text DEFAULT '',
  "categoria" text DEFAULT '',
  "origem" text DEFAULT '',
  "entity_type" text DEFAULT '',
  "entity_id" text DEFAULT '',
  "actor_id" text,
  "payload" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."competencia_transicao_locks" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "competencia_id" text,
  "versao_travada" text DEFAULT '',
  "acao" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."modelos_objetivo_atendimento" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "codigo" text DEFAULT '',
  "titulo" text DEFAULT '',
  "texto_singular" text DEFAULT '',
  "texto_plural" text DEFAULT '',
  "tipo_conteudo" text DEFAULT '',
  "status" text DEFAULT '',
  "versao" double precision,
  "ordem" double precision,
  "aplicavel_simplificada" boolean NOT NULL DEFAULT false,
  "aplicavel_completa" boolean NOT NULL DEFAULT false,
  "motivo_versao" text DEFAULT '',
  "data_versao" timestamptz,
  "criado_por" text DEFAULT '',
  "publicado_por" text DEFAULT '',
  "publicado_em" timestamptz,
  "atualizado_por" text DEFAULT '',
  "modelo_origem_id" text,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agentes_tecnicos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "auth_uid" uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  "email" text DEFAULT '',
  "emailVisibility" boolean NOT NULL DEFAULT false,
  "verified" boolean NOT NULL DEFAULT false,
  "nome_agente" text DEFAULT '',
  "is_agente_iops" boolean NOT NULL DEFAULT false,
  "ativo" boolean NOT NULL DEFAULT false,
  "escopo_descricao" text DEFAULT '',
  "is_agente_iesc" boolean NOT NULL DEFAULT false,
  "papel_rbac" text DEFAULT '',
  "agent_id" text DEFAULT '',
  "is_agente_isa" boolean NOT NULL DEFAULT false,
  "is_agente_icrm" boolean NOT NULL DEFAULT false,
  "is_agente_icon" boolean NOT NULL DEFAULT false,
  "is_agente_ipad" boolean NOT NULL DEFAULT false,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agent_fila_analise" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "event_id" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "actor_id" text DEFAULT '',
  "tipo" text DEFAULT '',
  "payload" jsonb,
  "status" text DEFAULT '',
  "processed_at" timestamptz,
  "attempt_count" double precision,
  "error" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agent_decisoes_cobertura" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "atendimento_id" text DEFAULT '',
  "turno" text DEFAULT '',
  "data_referencia" text DEFAULT '',
  "resultado" text DEFAULT '',
  "melhor_candidato_id" text DEFAULT '',
  "melhor_candidato_score" double precision,
  "melhor_candidato_nivel" text DEFAULT '',
  "candidatos_ranking" jsonb,
  "explicacao" text DEFAULT '',
  "status" text DEFAULT '',
  "actor_id" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agent_analises_escala" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "paciente_id" text DEFAULT '',
  "data_referencia" text DEFAULT '',
  "achados" jsonb,
  "status" text DEFAULT '',
  "actor_id" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agent_gatilho_iesc" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "event_id" text DEFAULT '',
  "paciente_id" text DEFAULT '',
  "data_alvo" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "actor_id" text DEFAULT '',
  "status" text DEFAULT '',
  "processed_at" timestamptz,
  "attempt_count" double precision,
  "error" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."academia_matriculas" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "usuario_id" text,
  "trilha_id" text DEFAULT '',
  "status" text DEFAULT '',
  "origem" text DEFAULT '',
  "iniciada_em" timestamptz,
  "concluida_em" timestamptz,
  "versao_catalogo" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."academia_progresso" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "usuario_id" text,
  "conteudo_id" text DEFAULT '',
  "tipo" text DEFAULT '',
  "curso_id" text DEFAULT '',
  "trilha_id" text DEFAULT '',
  "status" text DEFAULT '',
  "percentual" double precision,
  "segundos_video" double precision,
  "ultima_visita_em" timestamptz,
  "concluido_em" timestamptz,
  "versao_conteudo" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."academia_avaliacao_tentativas" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "usuario_id" text,
  "avaliacao_id" text DEFAULT '',
  "trilha_id" text DEFAULT '',
  "tentativa" double precision,
  "nota" double precision,
  "acertos" double precision,
  "total_questoes" double precision,
  "aprovado" boolean NOT NULL DEFAULT false,
  "respostas" jsonb,
  "versao_avaliacao" text DEFAULT '',
  "realizada_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."academia_certificados" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "usuario_id" text,
  "codigo" text DEFAULT '',
  "trilha_id" text DEFAULT '',
  "trilha_titulo" text DEFAULT '',
  "usuario_nome" text DEFAULT '',
  "perfil" text DEFAULT '',
  "nota_final" double precision,
  "status" text DEFAULT '',
  "versao_catalogo" text DEFAULT '',
  "emitido_em" timestamptz,
  "valido_ate" timestamptz,
  "evidencias" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."academia_assets" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "codigo" text DEFAULT '',
  "titulo" text DEFAULT '',
  "descricao" text DEFAULT '',
  "tipo" text DEFAULT '',
  "conteudo_id" text DEFAULT '',
  "arquivo" text DEFAULT '',
  "thumbnail" text DEFAULT '',
  "url_externa" text DEFAULT '',
  "duracao_segundos" double precision,
  "tamanho_bytes" double precision,
  "versao" double precision,
  "status" text DEFAULT '',
  "publicado_por" text DEFAULT '',
  "publicado_em" timestamptz,
  "legenda" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."academia_conteudo_status" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "conteudo_id" text DEFAULT '',
  "tipo_conteudo" text DEFAULT '',
  "status" text DEFAULT '',
  "revisao_necessaria" boolean NOT NULL DEFAULT false,
  "motivo_revisao" text DEFAULT '',
  "features_afetadas" jsonb,
  "versao_conteudo" text DEFAULT '',
  "atualizado_por" text DEFAULT '',
  "revisado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agent_isa_sessoes" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "channel" text DEFAULT '',
  "external_conversation_id" text DEFAULT '',
  "actor_tipo" text DEFAULT '',
  "actor_id" text DEFAULT '',
  "actor_status" text DEFAULT '',
  "status" text DEFAULT '',
  "turn_count" double precision,
  "started_at" timestamptz,
  "last_activity_at" timestamptz,
  "context" jsonb,
  "ended_reason" text DEFAULT '',
  "conversation_memory" jsonb,
  "concurrency_version" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."agent_audit" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "source" text DEFAULT '',
  "agent_id" text DEFAULT '',
  "actor_id" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "step_id" text DEFAULT '',
  "tool" text DEFAULT '',
  "channel" text DEFAULT '',
  "evento" text DEFAULT '',
  "status" text DEFAULT '',
  "business_outcome" text DEFAULT '',
  "metadata" jsonb,
  "occurred_at" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."workflow_execution" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "workflow_id" text DEFAULT '',
  "mission_id" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "status" text DEFAULT '',
  "business_outcome" text DEFAULT '',
  "input_inicial" jsonb,
  "actor_id" text DEFAULT '',
  "cancelamento_solicitado" boolean NOT NULL DEFAULT false,
  "started_at" timestamptz,
  "updated_at" timestamptz,
  "finished_at" timestamptz,
  "error" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."workflow_steps" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "workflow_id" text DEFAULT '',
  "step_id" text DEFAULT '',
  "agent_id" text DEFAULT '',
  "tool" text DEFAULT '',
  "status" text DEFAULT '',
  "business_outcome" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "result_metadata" jsonb,
  "error" jsonb,
  "attempt_count" double precision,
  "started_at" timestamptz,
  "finished_at" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."idempotency_keys" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "cache_key" text DEFAULT '',
  "agent_id" text DEFAULT '',
  "tool" text DEFAULT '',
  "status" text DEFAULT '',
  "resultado" jsonb,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."rate_limit_state" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "chave" text DEFAULT '',
  "janela_inicio" timestamptz,
  "contagem" double precision,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."handoff" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "handoff_id" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "agent_id" text DEFAULT '',
  "motivo" text DEFAULT '',
  "prioridade" text DEFAULT '',
  "estado_conversa" text DEFAULT '',
  "agente_responsavel" text DEFAULT '',
  "resolucao" text DEFAULT '',
  "alerta_status" text DEFAULT '',
  "alerta_detalhe" text DEFAULT '',
  "canal" text DEFAULT '',
  "wa_id" text DEFAULT '',
  "criado_em" timestamptz,
  "atualizado_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."approval" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "approval_id" text DEFAULT '',
  "agent_id" text DEFAULT '',
  "acao" text DEFAULT '',
  "motivo" text DEFAULT '',
  "dados_relevantes" jsonb,
  "risco" text DEFAULT '',
  "correlation_id" text DEFAULT '',
  "status" text DEFAULT '',
  "aprovador_id" text DEFAULT '',
  "decisao_em" timestamptz,
  "criado_em" timestamptz,
  "expira_em" timestamptz,
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."historico_recebimentos" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "recebimento_id" text,
  "paciente_id" text,
  "mes" text DEFAULT '',
  "valor_recebimento" double precision,
  "data_recebimento" timestamptz,
  "metodo_recebimento" text DEFAULT '',
  "observacoes" text DEFAULT '',
  "data_criacao" timestamptz DEFAULT now(),
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."atendimento_faturamento_locks" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "atendimento_id" text,
  "tipo" text DEFAULT '',
  "competencia_id" text,
  "snapshot_id" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public."paciente_transicao_estado" (
  "id" text PRIMARY KEY DEFAULT public.gen_pb_id(),
  "paciente_id" text,
  "estado_anterior" text DEFAULT '',
  "estado_novo" text DEFAULT '',
  "workflow_id" text DEFAULT '',
  "executado_por" text DEFAULT '',
  "created" timestamptz NOT NULL DEFAULT now(),
  "updated" timestamptz NOT NULL DEFAULT now()
);


-- Helpers de identidade para RLS e triggers (SECURITY DEFINER, estaveis na transacao)
CREATE OR REPLACE FUNCTION public.current_auth_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.users WHERE auth_uid = auth.uid() LIMIT 1),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.is_authenticated_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.users WHERE auth_uid = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_agent(agent_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.agentes_tecnicos
    WHERE auth_uid = auth.uid()
      AND ativo = true
      AND (
        upper(agent_id) = upper(agent_code)
        OR (upper(agent_code) = 'IOPS' AND is_agente_iops = true)
        OR (upper(agent_code) = 'IESC' AND is_agente_iesc = true)
        OR (upper(agent_code) = 'ISA' AND is_agente_isa = true)
        OR (upper(agent_code) = 'ICRM' AND is_agente_icrm = true)
        OR (upper(agent_code) = 'ICON' AND is_agente_icon = true)
        OR (upper(agent_code) = 'IPAD' AND is_agente_ipad = true)
      )
  );
$$;


-- Foreign keys (deferrable para suportar cargas/restores ordenados)
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_vinculo_diurno_id" FOREIGN KEY ("vinculo_diurno_id") REFERENCES public."profissional_clientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_vinculo_noturno_id" FOREIGN KEY ("vinculo_noturno_id") REFERENCES public."profissional_clientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_plano_assistencial_id" FOREIGN KEY ("plano_assistencial_id") REFERENCES public."planos_assistenciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_plano_item_id" FOREIGN KEY ("plano_item_id") REFERENCES public."plano_itens"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_cuidadora_diurno_id" FOREIGN KEY ("cuidadora_diurno_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_cuidadora_noturno_id" FOREIGN KEY ("cuidadora_noturno_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_cuidadora_diurno_titular_id" FOREIGN KEY ("cuidadora_diurno_titular_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimentos" ADD CONSTRAINT "fk_atendimentos_cuidadora_noturno_titular_id" FOREIGN KEY ("cuidadora_noturno_titular_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."adiantamentos" ADD CONSTRAINT "fk_adiantamentos_cuidadora_id" FOREIGN KEY ("cuidadora_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."pagamentos_cuidadoras" ADD CONSTRAINT "fk_pagamentos_cuidadoras_cuidadora_id" FOREIGN KEY ("cuidadora_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."pagamentos_cuidadoras" ADD CONSTRAINT "fk_pagamentos_cuidadoras_competencia_id" FOREIGN KEY ("competencia_id") REFERENCES public."competencias"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."pagamentos_cuidadoras" ADD CONSTRAINT "fk_pagamentos_cuidadoras_snapshot_id" FOREIGN KEY ("snapshot_id") REFERENCES public."competencia_snapshots"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."recebimentos_clientes" ADD CONSTRAINT "fk_recebimentos_clientes_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."recebimentos_clientes" ADD CONSTRAINT "fk_recebimentos_clientes_competencia_id" FOREIGN KEY ("competencia_id") REFERENCES public."competencias"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."recebimentos_clientes" ADD CONSTRAINT "fk_recebimentos_clientes_snapshot_id" FOREIGN KEY ("snapshot_id") REFERENCES public."competencia_snapshots"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."recebimentos_clientes" ADD CONSTRAINT "fk_recebimentos_clientes_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."profissional_clientes" ADD CONSTRAINT "fk_profissional_clientes_profissional_id" FOREIGN KEY ("profissional_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."profissional_clientes" ADD CONSTRAINT "fk_profissional_clientes_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos" ADD CONSTRAINT "fk_contratos_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos" ADD CONSTRAINT "fk_contratos_centro_custo_id" FOREIGN KEY ("centro_custo_id") REFERENCES public."centros_custo"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos" ADD CONSTRAINT "fk_contratos_proposta_id" FOREIGN KEY ("proposta_id") REFERENCES public."propostas"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos" ADD CONSTRAINT "fk_contratos_estudo_comercial_id" FOREIGN KEY ("estudo_comercial_id") REFERENCES public."estudos_comerciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."competencias" ADD CONSTRAINT "fk_competencias_centro_custo_id" FOREIGN KEY ("centro_custo_id") REFERENCES public."centros_custo"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."config_faturamento" ADD CONSTRAINT "fk_config_faturamento_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."config_faturamento" ADD CONSTRAINT "fk_config_faturamento_centro_custo_id" FOREIGN KEY ("centro_custo_id") REFERENCES public."centros_custo"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."config_pagamento" ADD CONSTRAINT "fk_config_pagamento_profissional_id" FOREIGN KEY ("profissional_id") REFERENCES public."cuidadoras"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."config_pagamento" ADD CONSTRAINT "fk_config_pagamento_centro_custo_id" FOREIGN KEY ("centro_custo_id") REFERENCES public."centros_custo"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."propostas" ADD CONSTRAINT "fk_propostas_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."propostas" ADD CONSTRAINT "fk_propostas_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."propostas" ADD CONSTRAINT "fk_propostas_plano_assistencial_id" FOREIGN KEY ("plano_assistencial_id") REFERENCES public."planos_assistenciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."propostas" ADD CONSTRAINT "fk_propostas_estudo_comercial_id" FOREIGN KEY ("estudo_comercial_id") REFERENCES public."estudos_comerciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."propostas" ADD CONSTRAINT "fk_propostas_simulacao_id" FOREIGN KEY ("simulacao_id") REFERENCES public."estudos_comerciais_simulacoes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."proposta_itens" ADD CONSTRAINT "fk_proposta_itens_proposta_id" FOREIGN KEY ("proposta_id") REFERENCES public."propostas"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."planos_assistenciais" ADD CONSTRAINT "fk_planos_assistenciais_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."planos_assistenciais" ADD CONSTRAINT "fk_planos_assistenciais_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."plano_itens" ADD CONSTRAINT "fk_plano_itens_plano_assistencial_id" FOREIGN KEY ("plano_assistencial_id") REFERENCES public."planos_assistenciais"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."historico_pagamentos" ADD CONSTRAINT "fk_historico_pagamentos_pagamento_id" FOREIGN KEY ("pagamento_id") REFERENCES public."pagamentos_cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."historico_pagamentos" ADD CONSTRAINT "fk_historico_pagamentos_cuidadora_id" FOREIGN KEY ("cuidadora_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."historico_pagamentos" ADD CONSTRAINT "fk_historico_pagamentos_competencia_id" FOREIGN KEY ("competencia_id") REFERENCES public."competencias"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_cuidadoras" ADD CONSTRAINT "fk_documentos_cuidadoras_cuidadora_id" FOREIGN KEY ("cuidadora_id") REFERENCES public."cuidadoras"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."reajustes_contratos" ADD CONSTRAINT "fk_reajustes_contratos_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."escalas_padrao" ADD CONSTRAINT "fk_escalas_padrao_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."eventos_assistenciais" ADD CONSTRAINT "fk_eventos_assistenciais_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."eventos_assistenciais" ADD CONSTRAINT "fk_eventos_assistenciais_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."eventos_assistenciais" ADD CONSTRAINT "fk_eventos_assistenciais_plano_id" FOREIGN KEY ("plano_id") REFERENCES public."planos_assistenciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."agenda_eventos_assistenciais" ADD CONSTRAINT "fk_agenda_eventos_assistenciais_evento_id" FOREIGN KEY ("evento_id") REFERENCES public."eventos_assistenciais"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."agenda_eventos_assistenciais" ADD CONSTRAINT "fk_agenda_eventos_assistenciais_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_gerados" ADD CONSTRAINT "fk_documentos_gerados_template_id" FOREIGN KEY ("template_id") REFERENCES public."templates"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_gerados" ADD CONSTRAINT "fk_documentos_gerados_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_gerados" ADD CONSTRAINT "fk_documentos_gerados_profissional_id" FOREIGN KEY ("profissional_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_gerados" ADD CONSTRAINT "fk_documentos_gerados_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_gerados" ADD CONSTRAINT "fk_documentos_gerados_documento_logico_id" FOREIGN KEY ("documento_logico_id") REFERENCES public."documentos_logicos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_gerados" ADD CONSTRAINT "fk_documentos_gerados_proposta_id" FOREIGN KEY ("proposta_id") REFERENCES public."propostas"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_gerados" ADD CONSTRAINT "fk_documentos_gerados_aditivo_id" FOREIGN KEY ("aditivo_id") REFERENCES public."contrato_aditivos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."doc_historico" ADD CONSTRAINT "fk_doc_historico_documento_id" FOREIGN KEY ("documento_id") REFERENCES public."documentos_gerados"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."template_versoes" ADD CONSTRAINT "fk_template_versoes_template_id" FOREIGN KEY ("template_id") REFERENCES public."templates"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."regras_escala" ADD CONSTRAINT "fk_regras_escala_tipo_atendimento_id" FOREIGN KEY ("tipo_atendimento_id") REFERENCES public."tipos_atendimento"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."regras_escala" ADD CONSTRAINT "fk_regras_escala_tipo_escala_id" FOREIGN KEY ("tipo_escala_id") REFERENCES public."tipos_escala"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."competencia_snapshots" ADD CONSTRAINT "fk_competencia_snapshots_competencia_id" FOREIGN KEY ("competencia_id") REFERENCES public."competencias"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."estudos_comerciais" ADD CONSTRAINT "fk_estudos_comerciais_lead_id" FOREIGN KEY ("lead_id") REFERENCES public."leads"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."estudos_comerciais" ADD CONSTRAINT "fk_estudos_comerciais_visita_tecnica_id" FOREIGN KEY ("visita_tecnica_id") REFERENCES public."visitas_tecnicas"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."leads" ADD CONSTRAINT "fk_leads_estudo_comercial_id" FOREIGN KEY ("estudo_comercial_id") REFERENCES public."estudos_comerciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."leads" ADD CONSTRAINT "fk_leads_objetivo_atendimento_id" FOREIGN KEY ("objetivo_atendimento_id") REFERENCES public."modelos_objetivo_atendimento"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."lead_followups" ADD CONSTRAINT "fk_lead_followups_lead_id" FOREIGN KEY ("lead_id") REFERENCES public."leads"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."estudos_comerciais_simulacoes" ADD CONSTRAINT "fk_estudos_comerciais_simulacoes_estudo_comercial_id" FOREIGN KEY ("estudo_comercial_id") REFERENCES public."estudos_comerciais"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."estudos_comerciais_simulacoes" ADD CONSTRAINT "fk_estudos_comerciais_simulacoes_cenario_origem_id" FOREIGN KEY ("cenario_origem_id") REFERENCES public."estudos_comerciais_simulacoes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_arquivos" ADD CONSTRAINT "fk_documentos_arquivos_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_arquivos" ADD CONSTRAINT "fk_documentos_arquivos_profissional_id" FOREIGN KEY ("profissional_id") REFERENCES public."cuidadoras"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_arquivos" ADD CONSTRAINT "fk_documentos_arquivos_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_arquivos" ADD CONSTRAINT "fk_documentos_arquivos_criado_por" FOREIGN KEY ("criado_por") REFERENCES public."users"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_arquivos" ADD CONSTRAINT "fk_documentos_arquivos_documento_anterior_id" FOREIGN KEY ("documento_anterior_id") REFERENCES public."documentos_arquivos"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contrato_aditivos" ADD CONSTRAINT "fk_contrato_aditivos_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contrato_aditivos" ADD CONSTRAINT "fk_contrato_aditivos_plano_assistencial_id" FOREIGN KEY ("plano_assistencial_id") REFERENCES public."planos_assistenciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."visitas_tecnicas" ADD CONSTRAINT "fk_visitas_tecnicas_estudo_comercial_id" FOREIGN KEY ("estudo_comercial_id") REFERENCES public."estudos_comerciais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos_documento" ADD CONSTRAINT "fk_contratos_documento_contrato_id" FOREIGN KEY ("contrato_id") REFERENCES public."contratos"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos_documento" ADD CONSTRAINT "fk_contratos_documento_template_id" FOREIGN KEY ("template_id") REFERENCES public."templates"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos_documento" ADD CONSTRAINT "fk_contratos_documento_sdp_template_id" FOREIGN KEY ("sdp_template_id") REFERENCES public."sdp_templates"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."contratos_documento_versoes" ADD CONSTRAINT "fk_contratos_documento_versoes_contrato_documento_id" FOREIGN KEY ("contrato_documento_id") REFERENCES public."contratos_documento"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."componentes_documentais" ADD CONSTRAINT "fk_componentes_documentais_categoria_id" FOREIGN KEY ("categoria_id") REFERENCES public."categorias_documento"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."componentes_documentais_versoes" ADD CONSTRAINT "fk_componentes_documentais_versoes_componente_id" FOREIGN KEY ("componente_id") REFERENCES public."componentes_documentais"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."sdp_template_versoes" ADD CONSTRAINT "fk_sdp_template_versoes_template" FOREIGN KEY ("template") REFERENCES public."sdp_templates"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documentos_logicos" ADD CONSTRAINT "fk_documentos_logicos_versao_atual_id" FOREIGN KEY ("versao_atual_id") REFERENCES public."documentos_gerados"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documento_favoritos" ADD CONSTRAINT "fk_documento_favoritos_usuario_id" FOREIGN KEY ("usuario_id") REFERENCES public."users"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."documento_favoritos" ADD CONSTRAINT "fk_documento_favoritos_documento_logico_id" FOREIGN KEY ("documento_logico_id") REFERENCES public."documentos_logicos"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."telemetry_events" ADD CONSTRAINT "fk_telemetry_events_actor_id" FOREIGN KEY ("actor_id") REFERENCES public."users"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."competencia_transicao_locks" ADD CONSTRAINT "fk_competencia_transicao_locks_competencia_id" FOREIGN KEY ("competencia_id") REFERENCES public."competencias"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."modelos_objetivo_atendimento" ADD CONSTRAINT "fk_modelos_objetivo_atendimento_modelo_origem_id" FOREIGN KEY ("modelo_origem_id") REFERENCES public."modelos_objetivo_atendimento"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."academia_matriculas" ADD CONSTRAINT "fk_academia_matriculas_usuario_id" FOREIGN KEY ("usuario_id") REFERENCES public."users"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."academia_progresso" ADD CONSTRAINT "fk_academia_progresso_usuario_id" FOREIGN KEY ("usuario_id") REFERENCES public."users"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."academia_avaliacao_tentativas" ADD CONSTRAINT "fk_academia_avaliacao_tentativas_usuario_id" FOREIGN KEY ("usuario_id") REFERENCES public."users"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."academia_certificados" ADD CONSTRAINT "fk_academia_certificados_usuario_id" FOREIGN KEY ("usuario_id") REFERENCES public."users"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."historico_recebimentos" ADD CONSTRAINT "fk_historico_recebimentos_recebimento_id" FOREIGN KEY ("recebimento_id") REFERENCES public."recebimentos_clientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."historico_recebimentos" ADD CONSTRAINT "fk_historico_recebimentos_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimento_faturamento_locks" ADD CONSTRAINT "fk_atendimento_faturamento_locks_atendimento_id" FOREIGN KEY ("atendimento_id") REFERENCES public."atendimentos"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."atendimento_faturamento_locks" ADD CONSTRAINT "fk_atendimento_faturamento_locks_competencia_id" FOREIGN KEY ("competencia_id") REFERENCES public."competencias"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public."paciente_transicao_estado" ADD CONSTRAINT "fk_paciente_transicao_estado_paciente_id" FOREIGN KEY ("paciente_id") REFERENCES public."pacientes"("id") ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;

-- Indices de performance e unicidade
CREATE UNIQUE INDEX IF NOT EXISTS "idx_email__pb_users_auth_" ON public."users" ("email") WHERE "email" IS NOT NULL AND "email" != '';
CREATE UNIQUE INDEX IF NOT EXISTS "idx_pac_codigo_unique" ON public."pacientes" ("codigo") WHERE "codigo" IS NOT NULL AND "codigo" != '';
CREATE INDEX IF NOT EXISTS "idx_alertas_status" ON public."alertas" (status);
CREATE INDEX IF NOT EXISTS "idx_alertas_status_tipo" ON public."alertas" (status,tipo);
CREATE INDEX IF NOT EXISTS "idx_atend_data" ON public."atendimentos" (data);
CREATE INDEX IF NOT EXISTS "idx_atend_pac_data" ON public."atendimentos" (paciente_id,data);
CREATE INDEX IF NOT EXISTS "idx_atend_cui_diurno_data" ON public."atendimentos" (cuidadora_diurno_id,data);
CREATE INDEX IF NOT EXISTS "idx_atend_cui_noturno_data" ON public."atendimentos" (cuidadora_noturno_id,data);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_atend_pac_data_unique" ON public."atendimentos" (paciente_id,data);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_atend_conflito_diurno_unique" ON public."atendimentos" (data,cuidadora_diurno_id) WHERE "cuidadora_diurno_id" IS NOT NULL AND "cuidadora_diurno_id" != '' AND COALESCE("estado", '') != 'cancelado';
CREATE UNIQUE INDEX IF NOT EXISTS "idx_atend_conflito_noturno_unique" ON public."atendimentos" (data,cuidadora_noturno_id) WHERE "cuidadora_noturno_id" IS NOT NULL AND "cuidadora_noturno_id" != '' AND COALESCE("estado", '') != 'cancelado';
CREATE INDEX IF NOT EXISTS "idx_adiant_data" ON public."adiantamentos" (data);
CREATE INDEX IF NOT EXISTS "idx_adiant_cui_data" ON public."adiantamentos" (cuidadora_id,data);
CREATE INDEX IF NOT EXISTS "idx_pag_mes" ON public."pagamentos_cuidadoras" (mes);
CREATE INDEX IF NOT EXISTS "idx_pag_status" ON public."pagamentos_cuidadoras" (status);
CREATE INDEX IF NOT EXISTS "idx_pag_cui_mes" ON public."pagamentos_cuidadoras" (cuidadora_id,mes);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_pag_comp_snap_versao_cuidadora" ON public."pagamentos_cuidadoras" (competencia_id,snapshot_versao,cuidadora_id);
CREATE INDEX IF NOT EXISTS "idx_pag_competencia_vigente" ON public."pagamentos_cuidadoras" (competencia_id,vigente);
CREATE INDEX IF NOT EXISTS "idx_receb_mes" ON public."recebimentos_clientes" (mes);
CREATE INDEX IF NOT EXISTS "idx_receb_status" ON public."recebimentos_clientes" (status);
CREATE INDEX IF NOT EXISTS "idx_receb_pac_mes" ON public."recebimentos_clientes" (paciente_id,mes);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_rec_comp_snap_versao_paciente" ON public."recebimentos_clientes" (competencia_id,snapshot_versao,paciente_id);
CREATE INDEX IF NOT EXISTS "idx_rec_competencia_vigente" ON public."recebimentos_clientes" (competencia_id,vigente);
CREATE INDEX IF NOT EXISTS "idx_profcli_prof" ON public."profissional_clientes" ("profissional_id");
CREATE INDEX IF NOT EXISTS "idx_profcli_pac" ON public."profissional_clientes" ("paciente_id");
CREATE INDEX IF NOT EXISTS "idx_profcli_par" ON public."profissional_clientes" ("profissional_id","paciente_id");
CREATE INDEX IF NOT EXISTS "idx_contratos_pac" ON public."contratos" ("paciente_id");
CREATE INDEX IF NOT EXISTS "idx_contratos_status" ON public."contratos" ("status");
CREATE INDEX IF NOT EXISTS "idx_comp_tipo" ON public."competencias" ("tipo");
CREATE INDEX IF NOT EXISTS "idx_comp_periodo" ON public."competencias" ("data_inicio","data_fim");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_comp_origem_ativacao_unique" ON public."competencias" (origem) WHERE origem LIKE 'ativacao_contrato:%';
CREATE INDEX IF NOT EXISTS "idx_cfgfat_contrato" ON public."config_faturamento" ("contrato_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_cf_contrato_ativo_unique" ON public."config_faturamento" (contrato_id) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS "idx_cfgpag_prof" ON public."config_pagamento" ("profissional_id");
CREATE INDEX IF NOT EXISTS "idx_prop_status" ON public."propostas" ("status");
CREATE INDEX IF NOT EXISTS "idx_prop_emissao" ON public."propostas" ("data_emissao");
CREATE INDEX IF NOT EXISTS "idx_propitens_prop" ON public."proposta_itens" ("proposta_id");
CREATE INDEX IF NOT EXISTS "idx_plano_contrato" ON public."planos_assistenciais" ("contrato_id");
CREATE INDEX IF NOT EXISTS "idx_plano_contrato_versao" ON public."planos_assistenciais" ("contrato_id","versao");
CREATE INDEX IF NOT EXISTS "idx_plano_status" ON public."planos_assistenciais" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_pa_contrato_vigente_unique" ON public."planos_assistenciais" (contrato_id) WHERE status = 'vigente';
CREATE INDEX IF NOT EXISTS "idx_planoitens_plano" ON public."plano_itens" ("plano_assistencial_id");
CREATE INDEX IF NOT EXISTS "idx_histpag_pagamento" ON public."historico_pagamentos" (pagamento_id);
CREATE INDEX IF NOT EXISTS "idx_despesas_data" ON public."despesas" (data);
CREATE INDEX IF NOT EXISTS "idx_despesas_categoria" ON public."despesas" (categoria);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_reaj_pac_data_valorant_unique" ON public."reajustes_contratos" (paciente_id,data_reajuste,valor_anterior);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_escpad_paciente" ON public."escalas_padrao" ("paciente_id");
CREATE INDEX IF NOT EXISTS "idx_pend_status"    ON public."pendencias_operacionais" ("status");
CREATE INDEX IF NOT EXISTS "idx_pend_severidade" ON public."pendencias_operacionais" ("severidade");
CREATE INDEX IF NOT EXISTS "idx_pend_categoria" ON public."pendencias_operacionais" ("categoria");
CREATE INDEX IF NOT EXISTS "idx_pend_chave"     ON public."pendencias_operacionais" ("chave_dedup");
CREATE INDEX IF NOT EXISTS "idx_ea_paciente" ON public."eventos_assistenciais" ("paciente_id");
CREATE INDEX IF NOT EXISTS "idx_ea_plano"    ON public."eventos_assistenciais" ("plano_id");
CREATE INDEX IF NOT EXISTS "idx_ea_tipo"     ON public."eventos_assistenciais" ("tipo");
CREATE INDEX IF NOT EXISTS "idx_ea_status"   ON public."eventos_assistenciais" ("status");
CREATE INDEX IF NOT EXISTS "idx_aga_evento"   ON public."agenda_eventos_assistenciais" ("evento_id");
CREATE INDEX IF NOT EXISTS "idx_aga_paciente" ON public."agenda_eventos_assistenciais" ("paciente_id");
CREATE INDEX IF NOT EXISTS "idx_aga_status"   ON public."agenda_eventos_assistenciais" ("status");
CREATE INDEX IF NOT EXISTS "idx_aga_datahora" ON public."agenda_eventos_assistenciais" ("data_hora");
CREATE INDEX IF NOT EXISTS "idx_templates_categoria" ON public."templates" ("categoria");
CREATE INDEX IF NOT EXISTS "idx_templates_ativo" ON public."templates" ("ativo");
CREATE INDEX IF NOT EXISTS "idx_docger_template" ON public."documentos_gerados" ("template_id");
CREATE INDEX IF NOT EXISTS "idx_docger_created"  ON public."documentos_gerados" ("created");
CREATE INDEX IF NOT EXISTS "idx_docger_paciente" ON public."documentos_gerados" (paciente_id);
CREATE INDEX IF NOT EXISTS "idx_docger_status" ON public."documentos_gerados" (status);
CREATE INDEX IF NOT EXISTS "idx_docger_pac_sta" ON public."documentos_gerados" (paciente_id,status);
CREATE INDEX IF NOT EXISTS "idx_docger_gerado_por" ON public."documentos_gerados" ("gerado_por");
CREATE INDEX IF NOT EXISTS "idx_docger_logico" ON public."documentos_gerados" ("documento_logico_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_docger_logico_versao" ON public."documentos_gerados" ("documento_logico_id", "versao");
CREATE INDEX IF NOT EXISTS "idx_docger_categoria_documento" ON public."documentos_gerados" ("categoria_documento");
CREATE INDEX IF NOT EXISTS "idx_docger_codigo_template_sdp" ON public."documentos_gerados" ("codigo_template_sdp");
CREATE INDEX IF NOT EXISTS "idx_docger_proposta" ON public."documentos_gerados" ("proposta_id");
CREATE INDEX IF NOT EXISTS "idx_docger_aditivo" ON public."documentos_gerados" ("aditivo_id");
CREATE INDEX IF NOT EXISTS "idx_dochist_documento" ON public."doc_historico" ("documento_id");
CREATE INDEX IF NOT EXISTS "idx_dochist_created"   ON public."doc_historico" ("created");
CREATE INDEX IF NOT EXISTS "idx_tplver_template" ON public."template_versoes" ("template_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_tplver_template_versao" ON public."template_versoes" ("template_id", "versao");
CREATE INDEX IF NOT EXISTS "idx_tplver_created"  ON public."template_versoes" ("created");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_turnos_codigo" ON public."turnos" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_turnos_ativo" ON public."turnos" ("ativo");
CREATE INDEX IF NOT EXISTS "idx_turnos_ordem" ON public."turnos" ("ordem");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ta_codigo" ON public."tipos_atendimento" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_ta_ativo" ON public."tipos_atendimento" ("ativo");
CREATE INDEX IF NOT EXISTS "idx_ta_ordem" ON public."tipos_atendimento" ("ordem");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_te_codigo" ON public."tipos_escala" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_te_ativo" ON public."tipos_escala" ("ativo");
CREATE INDEX IF NOT EXISTS "idx_te_ordem" ON public."tipos_escala" ("ordem");
CREATE INDEX IF NOT EXISTS "idx_re_ta" ON public."regras_escala" ("tipo_atendimento_id");
CREATE INDEX IF NOT EXISTS "idx_re_te" ON public."regras_escala" ("tipo_escala_id");
CREATE INDEX IF NOT EXISTS "idx_re_ativo" ON public."regras_escala" ("ativo");
CREATE INDEX IF NOT EXISTS "idx_re_prioridade" ON public."regras_escala" ("prioridade");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ep_codigo" ON public."estados_paciente" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_ep_ativo" ON public."estados_paciente" ("ativo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ec_codigo" ON public."estados_contrato" ("codigo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_epa_codigo" ON public."estados_plano_assistencial" ("codigo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ee_codigo" ON public."estados_escala" ("codigo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ea_codigo" ON public."estados_atendimento" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_cs_competencia" ON public."competencia_snapshots" ("competencia_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_cs_competencia_versao" ON public."competencia_snapshots" ("competencia_id", "versao");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_estudo_numero_versao" ON public."estudos_comerciais" ("numero_estudo","versao");
CREATE INDEX IF NOT EXISTS "idx_estudo_status" ON public."estudos_comerciais" ("status");
CREATE INDEX IF NOT EXISTS "idx_estudo_vigente" ON public."estudos_comerciais" ("vigente");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_lead_codigo" ON public."leads" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_lead_status" ON public."leads" ("status");
CREATE INDEX IF NOT EXISTS "idx_lead_origem" ON public."leads" ("origem");
CREATE INDEX IF NOT EXISTS "idx_lead_responsavel" ON public."leads" ("responsavel_id");
CREATE INDEX IF NOT EXISTS "idx_lead_temperatura" ON public."leads" ("temperatura");
CREATE INDEX IF NOT EXISTS "idx_fup_lead" ON public."lead_followups" ("lead_id");
CREATE INDEX IF NOT EXISTS "idx_fup_data" ON public."lead_followups" ("data");
CREATE INDEX IF NOT EXISTS "idx_fup_status" ON public."lead_followups" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_lc_tipo_codigo" ON public."leads_catalogos" ("tipo","codigo");
CREATE INDEX IF NOT EXISTS "idx_lc_ativo" ON public."leads_catalogos" ("ativo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_cli_codigo" ON public."clientes" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_cli_status" ON public."clientes" ("status");
CREATE INDEX IF NOT EXISTS "idx_cli_lead" ON public."clientes" ("lead_id");
CREATE INDEX IF NOT EXISTS "idx_cli_nome" ON public."clientes" ("nome");
CREATE INDEX IF NOT EXISTS "idx_ecsim_estudo" ON public."estudos_comerciais_simulacoes" ("estudo_comercial_id");
CREATE INDEX IF NOT EXISTS "idx_ecsim_status" ON public."estudos_comerciais_simulacoes" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ecsim_codigo" ON public."estudos_comerciais_simulacoes" ("codigo") WHERE "codigo" IS NOT NULL AND "codigo" != '';
CREATE INDEX IF NOT EXISTS "idx_ativ_entity" ON public."atividades_comerciais" ("entity_type","entity_id");
CREATE INDEX IF NOT EXISTS "idx_ativ_data" ON public."atividades_comerciais" ("data");
CREATE INDEX IF NOT EXISTS "idx_ativ_status" ON public."atividades_comerciais" ("status");
CREATE INDEX IF NOT EXISTS "idx_ativ_tipo" ON public."atividades_comerciais" ("tipo");
CREATE INDEX IF NOT EXISTS "idx_tl_entity" ON public."timeline_events" ("entity_type","entity_id","created");
CREATE INDEX IF NOT EXISTS "idx_tl_event_type" ON public."timeline_events" ("event_type");
CREATE INDEX IF NOT EXISTS "idx_tl_created" ON public."timeline_events" ("created");
CREATE INDEX IF NOT EXISTS "idx_docarq_tipo"       ON public."documentos_arquivos" ("tipo_documento");
CREATE INDEX IF NOT EXISTS "idx_docarq_status"     ON public."documentos_arquivos" ("status");
CREATE INDEX IF NOT EXISTS "idx_docarq_paciente"   ON public."documentos_arquivos" ("paciente_id");
CREATE INDEX IF NOT EXISTS "idx_docarq_profissional" ON public."documentos_arquivos" ("profissional_id");
CREATE INDEX IF NOT EXISTS "idx_docarq_contrato"   ON public."documentos_arquivos" ("contrato_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_docvinc_unico" ON public."documento_vinculos" ("documento_colecao", "documento_id", "entidade_colecao", "entidade_id");
CREATE INDEX IF NOT EXISTS "idx_docvinc_documento" ON public."documento_vinculos" ("documento_colecao", "documento_id");
CREATE INDEX IF NOT EXISTS "idx_docvinc_entidade"  ON public."documento_vinculos" ("entidade_colecao", "entidade_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ss_key" ON public."system_settings" ("key");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_pp_role" ON public."profile_preferences" ("role");
CREATE INDEX IF NOT EXISTS "idx_sa_user"   ON public."settings_audit" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_sa_origin" ON public."settings_audit" ("origin");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_up_user_id" ON public."user_preferences" ("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_org_slug" ON public."organization_settings" ("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_cat_doc_slug" ON public."categorias_documento" ("slug");
CREATE INDEX IF NOT EXISTS "idx_cat_doc_ordem" ON public."categorias_documento" ("ordem");
CREATE INDEX IF NOT EXISTS "idx_cat_doc_ativa" ON public."categorias_documento" ("ativa");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ph_chave" ON public."placeholder_catalog" ("chave");
CREATE INDEX IF NOT EXISTS "idx_ph_namespace" ON public."placeholder_catalog" ("namespace");
CREATE INDEX IF NOT EXISTS "idx_ph_ativo" ON public."placeholder_catalog" ("ativo");
CREATE INDEX IF NOT EXISTS "idx_layout_padrao" ON public."layouts_documento" ("padrao");
CREATE INDEX IF NOT EXISTS "idx_layout_ativo" ON public."layouts_documento" ("ativo");
CREATE INDEX IF NOT EXISTS "idx_vt_lead" ON public."visitas_tecnicas" ("lead_id");
CREATE INDEX IF NOT EXISTS "idx_vt_status" ON public."visitas_tecnicas" ("status");
CREATE INDEX IF NOT EXISTS "idx_vt_data_agendada" ON public."visitas_tecnicas" ("data_agendada");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ctrdoc_contrato_unico" ON public."contratos_documento" ("contrato_id");
CREATE INDEX IF NOT EXISTS "idx_ctrdoc_sdp_template" ON public."contratos_documento" ("sdp_template_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ctrdocv_versao_unica" ON public."contratos_documento_versoes" ("contrato_documento_id", "versao");
CREATE INDEX IF NOT EXISTS "idx_compdoc_tipo" ON public."componentes_documentais" ("tipo");
CREATE INDEX IF NOT EXISTS "idx_compdoc_categoria" ON public."componentes_documentais" ("categoria_id");
CREATE INDEX IF NOT EXISTS "idx_compdoc_ativo" ON public."componentes_documentais" ("ativo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_compdoc_codigo" ON public."componentes_documentais" ("codigo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_compdocv_versao_unica" ON public."componentes_documentais_versoes" ("componente_id", "versao");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_sdp_templates_registry_id" ON public."sdp_templates" ("registry_id");
CREATE INDEX IF NOT EXISTS "idx_sdp_templates_categoria" ON public."sdp_templates" ("categoria");
CREATE INDEX IF NOT EXISTS "idx_sdp_templates_estado" ON public."sdp_templates" ("estado");
CREATE INDEX IF NOT EXISTS "idx_sdp_templates_codigo" ON public."sdp_templates" ("codigo");
CREATE INDEX IF NOT EXISTS "idx_sdptplver_template" ON public."sdp_template_versoes" ("template");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_sdptplver_template_versao" ON public."sdp_template_versoes" ("template", "versao");
CREATE INDEX IF NOT EXISTS "idx_sdptplver_data" ON public."sdp_template_versoes" ("data");
CREATE INDEX IF NOT EXISTS "idx_dl_versao_atual" ON public."documentos_logicos" ("versao_atual_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_df_usuario_documento" ON public."documento_favoritos" ("usuario_id", "documento_logico_id");
CREATE INDEX IF NOT EXISTS "idx_te_event_name"   ON public."telemetry_events" ("event_name");
CREATE INDEX IF NOT EXISTS "idx_te_module"       ON public."telemetry_events" ("module");
CREATE INDEX IF NOT EXISTS "idx_te_categoria"    ON public."telemetry_events" ("categoria");
CREATE INDEX IF NOT EXISTS "idx_te_origem"       ON public."telemetry_events" ("origem");
CREATE INDEX IF NOT EXISTS "idx_te_occurred_at"  ON public."telemetry_events" ("occurred_at");
CREATE INDEX IF NOT EXISTS "idx_te_gate" ON public."telemetry_events" ("event_name","origem","categoria");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ctl_competencia_versao_unique" ON public."competencia_transicao_locks" ("competencia_id", "versao_travada");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_modobj_codigo_versao" ON public."modelos_objetivo_atendimento" ("codigo","versao");
CREATE INDEX IF NOT EXISTS "idx_modobj_status" ON public."modelos_objetivo_atendimento" ("status");
CREATE INDEX IF NOT EXISTS "idx_modobj_codigo" ON public."modelos_objetivo_atendimento" ("codigo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_email_pbc_agentes_tecnicos" ON public."agentes_tecnicos" ("email") WHERE "email" IS NOT NULL AND "email" != '';
CREATE UNIQUE INDEX IF NOT EXISTS "idx_agtfila_event_id" ON public."agent_fila_analise" ("event_id");
CREATE INDEX IF NOT EXISTS "idx_agtfila_status" ON public."agent_fila_analise" ("status");
CREATE INDEX IF NOT EXISTS "idx_agtdec_atendimento" ON public."agent_decisoes_cobertura" ("atendimento_id");
CREATE INDEX IF NOT EXISTS "idx_agtdec_correlation" ON public."agent_decisoes_cobertura" ("correlation_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_agtanalise_pac_data" ON public."agent_analises_escala" ("paciente_id", "data_referencia");
CREATE INDEX IF NOT EXISTS "idx_agtanalise_correlation" ON public."agent_analises_escala" ("correlation_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_agtgatiesc_event_id" ON public."agent_gatilho_iesc" ("event_id");
CREATE INDEX IF NOT EXISTS "idx_agtgatiesc_status" ON public."agent_gatilho_iesc" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_acad_matricula_unica" ON public."academia_matriculas" ("usuario_id","trilha_id");
CREATE INDEX IF NOT EXISTS "idx_acad_matricula_status" ON public."academia_matriculas" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_acad_prog_unico" ON public."academia_progresso" ("usuario_id","conteudo_id");
CREATE INDEX IF NOT EXISTS "idx_acad_prog_status" ON public."academia_progresso" ("status");
CREATE INDEX IF NOT EXISTS "idx_acad_prog_trilha" ON public."academia_progresso" ("trilha_id","updated");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_acad_tent_unica" ON public."academia_avaliacao_tentativas" ("usuario_id","avaliacao_id","tentativa");
CREATE INDEX IF NOT EXISTS "idx_acad_tent_aprovado" ON public."academia_avaliacao_tentativas" ("aprovado");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_acad_cert_codigo" ON public."academia_certificados" ("codigo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_acad_cert_vigente" ON public."academia_certificados" ("usuario_id","trilha_id","versao_catalogo") WHERE "status" = 'vigente';
CREATE UNIQUE INDEX IF NOT EXISTS "idx_acad_asset_codigo_versao" ON public."academia_assets" ("codigo","versao");
CREATE INDEX IF NOT EXISTS "idx_acad_asset_conteudo" ON public."academia_assets" ("conteudo_id");
CREATE INDEX IF NOT EXISTS "idx_acad_asset_status" ON public."academia_assets" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_acad_status_conteudo" ON public."academia_conteudo_status" ("conteudo_id");
CREATE INDEX IF NOT EXISTS "idx_acad_status_estado" ON public."academia_conteudo_status" ("status");
CREATE INDEX IF NOT EXISTS "idx_acad_status_revisao" ON public."academia_conteudo_status" ("revisao_necessaria");
CREATE INDEX IF NOT EXISTS "idx_agtisa_busca_ativa" ON public."agent_isa_sessoes" ("channel", "external_conversation_id", "actor_id", "status");
CREATE INDEX IF NOT EXISTS "idx_aa_correlation" ON public."agent_audit" ("correlation_id");
CREATE INDEX IF NOT EXISTS "idx_aa_workflow" ON public."agent_audit" ("workflow_id");
CREATE INDEX IF NOT EXISTS "idx_aa_agent_time" ON public."agent_audit" ("agent_id", "occurred_at");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_we_workflowid" ON public."workflow_execution" ("workflow_id");
CREATE INDEX IF NOT EXISTS "idx_we_status" ON public."workflow_execution" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ws_wf_step" ON public."workflow_steps" ("workflow_id", "step_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ik_cachekey" ON public."idempotency_keys" ("cache_key");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_rl_chave_janela" ON public."rate_limit_state" ("chave", "janela_inicio");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ho_handoffid" ON public."handoff" ("handoff_id");
CREATE INDEX IF NOT EXISTS "idx_ho_estado" ON public."handoff" ("estado_conversa");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ap_approvalid" ON public."approval" ("approval_id");
CREATE INDEX IF NOT EXISTS "idx_ap_status" ON public."approval" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_afl_atendimento_tipo_unique" ON public."atendimento_faturamento_locks" ("atendimento_id", "tipo");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_pte_paciente_anterior_unique" ON public."paciente_transicao_estado" ("paciente_id", "estado_anterior");

-- Triggers de updated
DROP TRIGGER IF EXISTS "trg_users_updated" ON public."users";
CREATE TRIGGER "trg_users_updated" BEFORE UPDATE ON public."users" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_pacientes_updated" ON public."pacientes";
CREATE TRIGGER "trg_pacientes_updated" BEFORE UPDATE ON public."pacientes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_cuidadoras_updated" ON public."cuidadoras";
CREATE TRIGGER "trg_cuidadoras_updated" BEFORE UPDATE ON public."cuidadoras" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_alertas_updated" ON public."alertas";
CREATE TRIGGER "trg_alertas_updated" BEFORE UPDATE ON public."alertas" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_atendimentos_updated" ON public."atendimentos";
CREATE TRIGGER "trg_atendimentos_updated" BEFORE UPDATE ON public."atendimentos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_adiantamentos_updated" ON public."adiantamentos";
CREATE TRIGGER "trg_adiantamentos_updated" BEFORE UPDATE ON public."adiantamentos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_pagamentos_cuidadoras_updated" ON public."pagamentos_cuidadoras";
CREATE TRIGGER "trg_pagamentos_cuidadoras_updated" BEFORE UPDATE ON public."pagamentos_cuidadoras" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_recebimentos_clientes_updated" ON public."recebimentos_clientes";
CREATE TRIGGER "trg_recebimentos_clientes_updated" BEFORE UPDATE ON public."recebimentos_clientes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_profissional_clientes_updated" ON public."profissional_clientes";
CREATE TRIGGER "trg_profissional_clientes_updated" BEFORE UPDATE ON public."profissional_clientes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_centros_custo_updated" ON public."centros_custo";
CREATE TRIGGER "trg_centros_custo_updated" BEFORE UPDATE ON public."centros_custo" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_contratos_updated" ON public."contratos";
CREATE TRIGGER "trg_contratos_updated" BEFORE UPDATE ON public."contratos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_competencias_updated" ON public."competencias";
CREATE TRIGGER "trg_competencias_updated" BEFORE UPDATE ON public."competencias" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_config_faturamento_updated" ON public."config_faturamento";
CREATE TRIGGER "trg_config_faturamento_updated" BEFORE UPDATE ON public."config_faturamento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_config_pagamento_updated" ON public."config_pagamento";
CREATE TRIGGER "trg_config_pagamento_updated" BEFORE UPDATE ON public."config_pagamento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_propostas_updated" ON public."propostas";
CREATE TRIGGER "trg_propostas_updated" BEFORE UPDATE ON public."propostas" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_proposta_itens_updated" ON public."proposta_itens";
CREATE TRIGGER "trg_proposta_itens_updated" BEFORE UPDATE ON public."proposta_itens" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_planos_assistenciais_updated" ON public."planos_assistenciais";
CREATE TRIGGER "trg_planos_assistenciais_updated" BEFORE UPDATE ON public."planos_assistenciais" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_plano_itens_updated" ON public."plano_itens";
CREATE TRIGGER "trg_plano_itens_updated" BEFORE UPDATE ON public."plano_itens" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_historico_pagamentos_updated" ON public."historico_pagamentos";
CREATE TRIGGER "trg_historico_pagamentos_updated" BEFORE UPDATE ON public."historico_pagamentos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_despesas_updated" ON public."despesas";
CREATE TRIGGER "trg_despesas_updated" BEFORE UPDATE ON public."despesas" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_documentos_cuidadoras_updated" ON public."documentos_cuidadoras";
CREATE TRIGGER "trg_documentos_cuidadoras_updated" BEFORE UPDATE ON public."documentos_cuidadoras" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_reajustes_contratos_updated" ON public."reajustes_contratos";
CREATE TRIGGER "trg_reajustes_contratos_updated" BEFORE UPDATE ON public."reajustes_contratos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_escalas_padrao_updated" ON public."escalas_padrao";
CREATE TRIGGER "trg_escalas_padrao_updated" BEFORE UPDATE ON public."escalas_padrao" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_pendencias_operacionais_updated" ON public."pendencias_operacionais";
CREATE TRIGGER "trg_pendencias_operacionais_updated" BEFORE UPDATE ON public."pendencias_operacionais" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_eventos_assistenciais_updated" ON public."eventos_assistenciais";
CREATE TRIGGER "trg_eventos_assistenciais_updated" BEFORE UPDATE ON public."eventos_assistenciais" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agenda_eventos_assistenciais_updated" ON public."agenda_eventos_assistenciais";
CREATE TRIGGER "trg_agenda_eventos_assistenciais_updated" BEFORE UPDATE ON public."agenda_eventos_assistenciais" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_templates_updated" ON public."templates";
CREATE TRIGGER "trg_templates_updated" BEFORE UPDATE ON public."templates" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_documentos_gerados_updated" ON public."documentos_gerados";
CREATE TRIGGER "trg_documentos_gerados_updated" BEFORE UPDATE ON public."documentos_gerados" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_doc_historico_updated" ON public."doc_historico";
CREATE TRIGGER "trg_doc_historico_updated" BEFORE UPDATE ON public."doc_historico" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_template_versoes_updated" ON public."template_versoes";
CREATE TRIGGER "trg_template_versoes_updated" BEFORE UPDATE ON public."template_versoes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_turnos_updated" ON public."turnos";
CREATE TRIGGER "trg_turnos_updated" BEFORE UPDATE ON public."turnos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_tipos_atendimento_updated" ON public."tipos_atendimento";
CREATE TRIGGER "trg_tipos_atendimento_updated" BEFORE UPDATE ON public."tipos_atendimento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_tipos_escala_updated" ON public."tipos_escala";
CREATE TRIGGER "trg_tipos_escala_updated" BEFORE UPDATE ON public."tipos_escala" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_regras_escala_updated" ON public."regras_escala";
CREATE TRIGGER "trg_regras_escala_updated" BEFORE UPDATE ON public."regras_escala" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_estados_paciente_updated" ON public."estados_paciente";
CREATE TRIGGER "trg_estados_paciente_updated" BEFORE UPDATE ON public."estados_paciente" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_estados_contrato_updated" ON public."estados_contrato";
CREATE TRIGGER "trg_estados_contrato_updated" BEFORE UPDATE ON public."estados_contrato" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_estados_plano_assistencial_updated" ON public."estados_plano_assistencial";
CREATE TRIGGER "trg_estados_plano_assistencial_updated" BEFORE UPDATE ON public."estados_plano_assistencial" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_estados_escala_updated" ON public."estados_escala";
CREATE TRIGGER "trg_estados_escala_updated" BEFORE UPDATE ON public."estados_escala" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_estados_atendimento_updated" ON public."estados_atendimento";
CREATE TRIGGER "trg_estados_atendimento_updated" BEFORE UPDATE ON public."estados_atendimento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_competencia_snapshots_updated" ON public."competencia_snapshots";
CREATE TRIGGER "trg_competencia_snapshots_updated" BEFORE UPDATE ON public."competencia_snapshots" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_estudos_comerciais_updated" ON public."estudos_comerciais";
CREATE TRIGGER "trg_estudos_comerciais_updated" BEFORE UPDATE ON public."estudos_comerciais" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_leads_updated" ON public."leads";
CREATE TRIGGER "trg_leads_updated" BEFORE UPDATE ON public."leads" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_lead_followups_updated" ON public."lead_followups";
CREATE TRIGGER "trg_lead_followups_updated" BEFORE UPDATE ON public."lead_followups" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_leads_catalogos_updated" ON public."leads_catalogos";
CREATE TRIGGER "trg_leads_catalogos_updated" BEFORE UPDATE ON public."leads_catalogos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_clientes_updated" ON public."clientes";
CREATE TRIGGER "trg_clientes_updated" BEFORE UPDATE ON public."clientes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_estudos_comerciais_simulacoes_updated" ON public."estudos_comerciais_simulacoes";
CREATE TRIGGER "trg_estudos_comerciais_simulacoes_updated" BEFORE UPDATE ON public."estudos_comerciais_simulacoes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_atividades_comerciais_updated" ON public."atividades_comerciais";
CREATE TRIGGER "trg_atividades_comerciais_updated" BEFORE UPDATE ON public."atividades_comerciais" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_timeline_events_updated" ON public."timeline_events";
CREATE TRIGGER "trg_timeline_events_updated" BEFORE UPDATE ON public."timeline_events" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_documentos_arquivos_updated" ON public."documentos_arquivos";
CREATE TRIGGER "trg_documentos_arquivos_updated" BEFORE UPDATE ON public."documentos_arquivos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_documento_vinculos_updated" ON public."documento_vinculos";
CREATE TRIGGER "trg_documento_vinculos_updated" BEFORE UPDATE ON public."documento_vinculos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_system_settings_updated" ON public."system_settings";
CREATE TRIGGER "trg_system_settings_updated" BEFORE UPDATE ON public."system_settings" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_profile_preferences_updated" ON public."profile_preferences";
CREATE TRIGGER "trg_profile_preferences_updated" BEFORE UPDATE ON public."profile_preferences" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_settings_audit_updated" ON public."settings_audit";
CREATE TRIGGER "trg_settings_audit_updated" BEFORE UPDATE ON public."settings_audit" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_company_settings_updated" ON public."company_settings";
CREATE TRIGGER "trg_company_settings_updated" BEFORE UPDATE ON public."company_settings" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_user_preferences_updated" ON public."user_preferences";
CREATE TRIGGER "trg_user_preferences_updated" BEFORE UPDATE ON public."user_preferences" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_organization_settings_updated" ON public."organization_settings";
CREATE TRIGGER "trg_organization_settings_updated" BEFORE UPDATE ON public."organization_settings" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_categorias_documento_updated" ON public."categorias_documento";
CREATE TRIGGER "trg_categorias_documento_updated" BEFORE UPDATE ON public."categorias_documento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_placeholder_catalog_updated" ON public."placeholder_catalog";
CREATE TRIGGER "trg_placeholder_catalog_updated" BEFORE UPDATE ON public."placeholder_catalog" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_layouts_documento_updated" ON public."layouts_documento";
CREATE TRIGGER "trg_layouts_documento_updated" BEFORE UPDATE ON public."layouts_documento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_contrato_aditivos_updated" ON public."contrato_aditivos";
CREATE TRIGGER "trg_contrato_aditivos_updated" BEFORE UPDATE ON public."contrato_aditivos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_visitas_tecnicas_updated" ON public."visitas_tecnicas";
CREATE TRIGGER "trg_visitas_tecnicas_updated" BEFORE UPDATE ON public."visitas_tecnicas" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_contratos_documento_updated" ON public."contratos_documento";
CREATE TRIGGER "trg_contratos_documento_updated" BEFORE UPDATE ON public."contratos_documento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_contratos_documento_versoes_updated" ON public."contratos_documento_versoes";
CREATE TRIGGER "trg_contratos_documento_versoes_updated" BEFORE UPDATE ON public."contratos_documento_versoes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_componentes_documentais_updated" ON public."componentes_documentais";
CREATE TRIGGER "trg_componentes_documentais_updated" BEFORE UPDATE ON public."componentes_documentais" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_componentes_documentais_versoes_updated" ON public."componentes_documentais_versoes";
CREATE TRIGGER "trg_componentes_documentais_versoes_updated" BEFORE UPDATE ON public."componentes_documentais_versoes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_sdp_templates_updated" ON public."sdp_templates";
CREATE TRIGGER "trg_sdp_templates_updated" BEFORE UPDATE ON public."sdp_templates" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_sdp_template_versoes_updated" ON public."sdp_template_versoes";
CREATE TRIGGER "trg_sdp_template_versoes_updated" BEFORE UPDATE ON public."sdp_template_versoes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_documentos_logicos_updated" ON public."documentos_logicos";
CREATE TRIGGER "trg_documentos_logicos_updated" BEFORE UPDATE ON public."documentos_logicos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_documento_favoritos_updated" ON public."documento_favoritos";
CREATE TRIGGER "trg_documento_favoritos_updated" BEFORE UPDATE ON public."documento_favoritos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_telemetry_events_updated" ON public."telemetry_events";
CREATE TRIGGER "trg_telemetry_events_updated" BEFORE UPDATE ON public."telemetry_events" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_competencia_transicao_locks_updated" ON public."competencia_transicao_locks";
CREATE TRIGGER "trg_competencia_transicao_locks_updated" BEFORE UPDATE ON public."competencia_transicao_locks" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_modelos_objetivo_atendimento_updated" ON public."modelos_objetivo_atendimento";
CREATE TRIGGER "trg_modelos_objetivo_atendimento_updated" BEFORE UPDATE ON public."modelos_objetivo_atendimento" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agentes_tecnicos_updated" ON public."agentes_tecnicos";
CREATE TRIGGER "trg_agentes_tecnicos_updated" BEFORE UPDATE ON public."agentes_tecnicos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agent_fila_analise_updated" ON public."agent_fila_analise";
CREATE TRIGGER "trg_agent_fila_analise_updated" BEFORE UPDATE ON public."agent_fila_analise" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agent_decisoes_cobertura_updated" ON public."agent_decisoes_cobertura";
CREATE TRIGGER "trg_agent_decisoes_cobertura_updated" BEFORE UPDATE ON public."agent_decisoes_cobertura" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agent_analises_escala_updated" ON public."agent_analises_escala";
CREATE TRIGGER "trg_agent_analises_escala_updated" BEFORE UPDATE ON public."agent_analises_escala" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agent_gatilho_iesc_updated" ON public."agent_gatilho_iesc";
CREATE TRIGGER "trg_agent_gatilho_iesc_updated" BEFORE UPDATE ON public."agent_gatilho_iesc" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_academia_matriculas_updated" ON public."academia_matriculas";
CREATE TRIGGER "trg_academia_matriculas_updated" BEFORE UPDATE ON public."academia_matriculas" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_academia_progresso_updated" ON public."academia_progresso";
CREATE TRIGGER "trg_academia_progresso_updated" BEFORE UPDATE ON public."academia_progresso" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_academia_avaliacao_tentativas_updated" ON public."academia_avaliacao_tentativas";
CREATE TRIGGER "trg_academia_avaliacao_tentativas_updated" BEFORE UPDATE ON public."academia_avaliacao_tentativas" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_academia_certificados_updated" ON public."academia_certificados";
CREATE TRIGGER "trg_academia_certificados_updated" BEFORE UPDATE ON public."academia_certificados" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_academia_assets_updated" ON public."academia_assets";
CREATE TRIGGER "trg_academia_assets_updated" BEFORE UPDATE ON public."academia_assets" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_academia_conteudo_status_updated" ON public."academia_conteudo_status";
CREATE TRIGGER "trg_academia_conteudo_status_updated" BEFORE UPDATE ON public."academia_conteudo_status" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agent_isa_sessoes_updated" ON public."agent_isa_sessoes";
CREATE TRIGGER "trg_agent_isa_sessoes_updated" BEFORE UPDATE ON public."agent_isa_sessoes" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_agent_audit_updated" ON public."agent_audit";
CREATE TRIGGER "trg_agent_audit_updated" BEFORE UPDATE ON public."agent_audit" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_workflow_execution_updated" ON public."workflow_execution";
CREATE TRIGGER "trg_workflow_execution_updated" BEFORE UPDATE ON public."workflow_execution" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_workflow_steps_updated" ON public."workflow_steps";
CREATE TRIGGER "trg_workflow_steps_updated" BEFORE UPDATE ON public."workflow_steps" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_idempotency_keys_updated" ON public."idempotency_keys";
CREATE TRIGGER "trg_idempotency_keys_updated" BEFORE UPDATE ON public."idempotency_keys" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_rate_limit_state_updated" ON public."rate_limit_state";
CREATE TRIGGER "trg_rate_limit_state_updated" BEFORE UPDATE ON public."rate_limit_state" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_handoff_updated" ON public."handoff";
CREATE TRIGGER "trg_handoff_updated" BEFORE UPDATE ON public."handoff" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_approval_updated" ON public."approval";
CREATE TRIGGER "trg_approval_updated" BEFORE UPDATE ON public."approval" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_historico_recebimentos_updated" ON public."historico_recebimentos";
CREATE TRIGGER "trg_historico_recebimentos_updated" BEFORE UPDATE ON public."historico_recebimentos" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_atendimento_faturamento_locks_updated" ON public."atendimento_faturamento_locks";
CREATE TRIGGER "trg_atendimento_faturamento_locks_updated" BEFORE UPDATE ON public."atendimento_faturamento_locks" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS "trg_paciente_transicao_estado_updated" ON public."paciente_transicao_estado";
CREATE TRIGGER "trg_paciente_transicao_estado_updated" BEFORE UPDATE ON public."paciente_transicao_estado" FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
