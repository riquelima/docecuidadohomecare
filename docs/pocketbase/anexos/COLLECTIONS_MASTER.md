# COLLECTIONS_MASTER — Base de Conhecimento das Coleções PocketBase

> **Documento de conhecimento — gerado a partir de leitura direta do código-fonte
> (`apps/pocketbase/pb_migrations/*.js`, services, hooks, engines). Nenhum arquivo de
> código, schema ou documentação existente foi alterado para produzir este documento.**
>
> **Origem:** TASK-KNOWLEDGE-001. **Data:** 2026-07-03.
> **Como manter:** sempre que uma migration criar/alterar uma collection, atualizar a
> seção correspondente aqui. Este documento descreve o estado do código no momento em
> que foi escrito — puede ficar desatualizado se não for revisado a cada sprint.

Convenção usada em cada entrada: **Finalidade**, **Campos principais**,
**Relacionamentos**, **Migrations relacionadas**, **Quem escreve**, **Quem lê**,
**Fonte única da verdade de**, **Observações**.

---

> Comparação direta com o banco de dados vigente (`apps/pocketbase/pb_data/data.db`, tabela `_collections`, estado final após as 246 migrations existentes hoje em `pb_migrations/`) confirma que este documento está **significativamente desatualizado em cobertura**: existem hoje **70 coleções de aplicação** (fora as 5 coleções de sistema do PocketBase — `_authOrigins`, `_externalAuths`, `_mfas`, `_otps`, `_superusers`), contra as ~30 coleções descritas abaixo. **Não documentadas nesta base:** `atividades_comerciais`, `categorias_documento`, `clientes`, `company_settings`, `componentes_documentais`, `componentes_documentais_versoes`, `contrato_aditivos`, `contratos_documento`, `contratos_documento_versoes`, `documento_vinculos`, `documentos_arquivos`, `documentos_logicos`, `estudos_comerciais`, `estudos_comerciais_simulacoes`, `layouts_documento`, `lead_followups`, `leads`, `leads_catalogos`, `organization_settings`, `placeholder_catalog`, `profile_preferences`, `sdp_template_versoes`, `sdp_templates`, `settings_audit`, `system_settings`, `telemetry_events`, `timeline_events`, `user_preferences`, `visitas_tecnicas` (lista não exaustiva).
>
> Um exemplo objetivamente comprovado de **conteúdo já documentado ter ficado
> desatualizado** (não só faltando conteúdo novo): a entrada `contratos` abaixo
> descreve `status` como "enum fechado: `ativo`/`suspenso`/`encerrado`". O schema
> real hoje tem `status` com valores `rascunho`/`enviado`/`assinado`/`vigente`/
> `suspenso`/`encerrado` (**sem `ativo`**) e um campo novo, `status_contratual`
> (`em_elaboracao`/`gerado`/`enviado`/`aguardando_assinatura`/`assinado`/`ativo`/
> `encerrado`/`cancelado`), que **já cobre o valor "cancelado"** que a observação
> original apontava como ausente. `contratos` também ganhou ~15 campos novos não
> listados aqui (`cliente_id`, `proposta_id`, `estudo_comercial_id`, `lead_id`,
> `base_calculo`, `valor_fixo`, `ciclo`, `canal_envio`, `data_envio`, `enviado_por`,
> `data_assinatura`, `forma_assinatura`, `assinado_por`, `workflow_id`,
> `origem_execucao`, `decision_id`).
> Dado o volume da lacuna (cobertura de ~43% das coleções existentes, e pelo menos uma entrada documentada já com fatos incorretos), uma correção pontual célula-a- célula não é confiável — **recomenda-se regeneração completa deste documento a partir do código/schema atual**, fora do escopo de uma correção documental.

---

## 1. Domínio Pacientes / Cuidadoras

### `pacientes`
- **Finalidade:** cadastro central do paciente/cliente — dados pessoais, contratuais e financeiros legados.
- **Campos principais:** `nome`, `valor_diario`, `status` (ativo/inativo), `tipo_atendimento`, `tipo_cobranca` (mensal/quinzenal/semanal/diario/por_hora/por_plantao/pacote/personalizada), `valor_contrato_mensal`, `valor_quinzenal`, `valor_semanal`, `valor_hora`, `horas_contratadas`, `valor_plantao_diurno/noturno/24h`, `valor_pacote_total`, `dia_fechamento`, `dia_faturamento`, `dia_vencimento`, `percentual_imposto`, `responsavel_financeiro`, `escala_personalizada` (JSON), `numero_contrato`, `status_contrato`, `data_nascimento`, `cpf_responsavel` e demais dados do responsável.
- **Relacionamentos:** referenciado por `contratos`, `atendimentos`, `profissional_clientes`, `planos_assistenciais`, `reajustes_contratos`, `escalas_padrao`, `eventos_assistenciais`, `agenda_eventos_assistenciais`, `propostas` (opcional).
- **Migrations relacionadas:** `001_created_pacientes`, `004_add_contract_fields_pacientes`, `005_add_modalidade_e_contrato_pacientes`, `009_add_imposto_paciente`, `014_expand_pacientes`, `017_pacientes_campos_opcionais`, `018_migrate_legacy_fields` (consolidação `forma_cobranca→tipo_cobranca`, `modalidade_atendimento→tipo_atendimento`).
- **Quem escreve:** `pacientesService.js`; `PacienteFormModal.jsx`; `AssistenteImplantacaoPage.jsx`; `ImportacaoModal.jsx`; `workflowExecutor.js` (`CRIACAO_PACIENTE`, `REAJUSTE_CONTRATUAL`); `useReajustes.js`.
- **Quem lê:** praticamente todos os motores financeiros/escala (`financialEngine`, `escalaShared.js`, `escalaEngine/generator.js`, `businessRulesEngine/registry.js`) e a maioria das telas/relatórios.
- **Fonte única da verdade de:** dados cadastrais/clínicos básicos. **Não deveria ser** (mas hoje ainda é, na prática) a fonte de cálculo financeiro — ver `config_faturamento` e `ARQUITETURA_COMERCIAL.md`.
- **Observações:** contém o maior volume de dívida técnica do sistema — campos financeiros duplicados com `contratos`/`config_faturamento` (ver seção 8 e `TD-006`, `IMPACT-001`). `tipo_cobranca` mistura periodicidade e método de apuração (`DEC-007`).

### `cuidadoras`
- **Finalidade:** cadastro do profissional (cuidador/técnico/enfermeiro).
- **Campos principais:** dados pessoais, `valor_plantao`/`valor_diario` (valor base, com `valor_plantao` como campo atual e `valor_diario` mantido por compatibilidade), `percentual_encargos`, campos de endereço/contato adicionados em migrations posteriores.
- **Relacionamentos:** referenciado por `atendimentos` (diurno/noturno), `profissional_clientes`, `config_pagamento`, `documentos_cuidadoras`, `pagamentos_cuidadoras`, `adiantamentos`, `historico_pagamentos`.
- **Migrations relacionadas:** `001_created_cuidadoras`, `1781620000_add_cuidadora_fields`, `1781622000_profissionais_upgrade`, `1781623000_remove_valor_hora` (removeu campo sem uso).
- **Quem escreve:** `cuidadorasService.js`, `CuidadoraFormModal.jsx`.
- **Quem lê:** `escalaEngine`, `financialEngine`, `useAdiantamentos.js`, `usePagamentos.js`, telas de escala/pagamento.
- **Fonte única da verdade de:** cadastro do profissional e, na ausência de alocação específica (`profissional_clientes`), o valor-base do plantão.
- **Observações:** `valor_diario` neste collection é semanticamente diferente de `pacientes.valor_diario` (custo do profissional vs. valor cobrado do cliente) — mesmo nome, coleções e significados diferentes; risco de confusão em buscas textuais no código.

### `profissional_clientes`
- **Finalidade:** vínculo N:N entre profissional e paciente — permite valor/regra específicos por par, sem duplicar cadastro.
- **Campos principais:** `profissional_id`, `paciente_id`, `valor_diurno`, `valor_noturno`, `valor_plantao`, `percentual_encargos`, `tipo_pagamento`, `data_inicio`/`data_fim`, `ativo`.
- **Relacionamentos:** `cuidadoras` + `pacientes`.
- **Migrations relacionadas:** `004_created_profissional_clientes`.
- **Quem escreve:** `cuidadorasService.js`.
- **Quem lê:** `escalaEngine/generator.js` e `escalaShared.js` (`resolverCustoPlantao` prioriza esta alocação sobre o valor-base da cuidadora).
- **Fonte única da verdade de:** valor de plantão quando há alocação específica paciente↔profissional.
- **Observações:** é o único ponto do sistema onde o custo do profissional já é corretamente modelado "por contexto" — padrão que `config_faturamento` replica do lado do cliente.

### `documentos_cuidadoras`
- **Finalidade:** controle de documentos obrigatórios do profissional (ASO, contrato de trabalho, vale-transporte etc.) com vencimento.
- **Campos principais:** `cuidadora_id`, `tipo_documento` (aso/contrato_trabalho/vale_transporte/identidade_ctps/exame_periodico/outro), `data_emissao`, `data_vencimento` (obrigatório), `observacoes`.
- **Relacionamentos:** `cuidadoras`.
- **Migrations relacionadas:** `004_created_documentos_cuidadoras`, `1781330019_011_add_arquivo_documentos`.
- **Quem escreve/lê:** `documentosService.js`, tela de Cuidadoras.
- **Fonte única da verdade de:** vencimento de documentação do profissional (usado por alertas de vencimento).
- **Observações:** não confundir com `documentos_gerados` (Document Engine) — são dois domínios de "documento" totalmente distintos.

---

## 2. Domínio Escala / Operacional

### `atendimentos`
- **Finalidade:** núcleo operacional — 1 plantão real (identidade = Cuidadora + Data + Turno, nunca contagem de registros de paciente).
- **Campos principais:** `paciente_id`, `cuidadora_diurno_id`, `cuidadora_noturno_id`, `data`, `status`, `custo_total`, `faturamento`, `valor_pago_diurno`, `valor_pago_noturno` (snapshot financeiro gravado no momento da geração/edição do plantão — fonte oficial para cálculos retroativos, `DEC-004`), `origem`, `observacoes_diurno/noturno`.
- **Relacionamentos:** `pacientes`, `cuidadoras` (x2, diurno/noturno).
- **Migrations relacionadas:** `002_created_atendimentos` + ~12 migrations incrementais (`004_add_vinculo_to_atendimentos`, `006_add_valor_pago_atendimentos`, `remove/add_cuidadora_*`, `008_add_origem_plano_atendimentos`, `008_add_espera_turnos_atendimentos`).
- **Quem escreve:** `escalaEngine/generator.js` (geração em lote), `AtendimentoFormModal.jsx` (manual), `workflowExecutor.js` (cancelamentos/reativações em massa).
- **Quem lê:** `financialEngine` (cálculo de recebimento/pagamento), `useAdiantamentos.js`, `useRecebimentos.js`, `usePagamentos.js`, relatórios, `HistoricoPage.jsx`.
- **Fonte única da verdade de:** valores financeiros históricos de um plantão já realizado (`DEC-004`) — nunca recalcular a partir do cadastro atual de paciente/cuidadora para dados passados.
- **Observações:** a contagem de "plantões" deve sempre ser feita sobre linhas únicas desta coleção por Cuidadora+Data+Turno, nunca por registros de paciente associados (regra de negócio explícita do projeto).

### `escalas_padrao`
- **Finalidade:** template de escala recorrente por paciente (padrão diurno/noturno: rotativo ou fixo, com mapa de cuidadoras por dia).
- **Campos principais:** `paciente_id` (único), `diurno_modo`/`noturno_modo` (nenhum/rotativo/fixo), `diurno_cuidadoras`/`noturno_cuidadoras` (relation múltipla, até 10), `diurno_mapa`/`noturno_mapa` (JSON).
- **Relacionamentos:** `pacientes`, `cuidadoras`.
- **Migrations relacionadas:** `005_created_escalas_padrao`, `1781330024_016_add_24x24_escala_padrao`.
- **Quem escreve/lê:** `escalasService.js`, `EscalaPadraoModal.jsx`, `escalaEngine/generator.js` (usa como base para gerar `atendimentos`).
- **Fonte única da verdade de:** o padrão recorrente de escala — não representa plantões reais, apenas o template.

### `turnos`, `tipos_atendimento`, `tipos_escala`, `regras_escala` (Motor de Escalas — catálogo)
- **Finalidade:** catálogo administrável do motor de escalas (Sprint 024) — substitui valores fixos no código por dados configuráveis: turnos (`hora_inicio`/`hora_fim`/`duracao_horas`), tipos de atendimento, tipos de escala e regras de geração (`min_profissionais`, `max_profissionais`, `permite_fracionamento`, `cobertura_obrigatoria`).
- **Migrations relacionadas:** `024_motor_escalas_collections` (cria as 4 de uma vez).
- **Quem escreve:** `MotorEscalasAdmin.jsx` (tela administrativa dedicada).
- **Quem lê:** `escalasService.js`, `useEscalaCatalogos.js` (fonte única de catálogo usada tanto em `PacienteFormModal` quanto em `AtendimentoFormModal`, corrigindo a duplicação de catálogo do BUG-001 desta sprint).
- **Fonte única da verdade de:** nomenclatura e regras de turnos/tipos usados em toda a interface de escala.

### `pendencias_operacionais`
- **Finalidade:** camada de gestão entre Saúde do Sistema (auditoria) e a equipe operacional — converte findings de auditoria em itens acionáveis.
- **Campos principais:** `titulo`, `descricao`, `categoria` (comercial/operacional/financeiro/gerencial/sistema), `severidade` (critica/alta/media/baixa), `origem` (auditoria/manual), `entidade_tipo`/`entidade_id`, `rota`/`rota_label` (deep-link de correção), `status` (aberta/em_andamento/resolvida/ignorada), `chave_dedup` (`categoria::entidade_id`, evita duplicar pendência do mesmo problema), `historico_status` (JSON, nunca apagado), `count_afetados`.
- **Migrations relacionadas:** `010_created_pendencias_operacionais`.
- **Quem escreve/lê:** `pendenciasService.js` (contém lógica de negócio — deduplicação — exceção deliberada ao padrão "service = DAL pura" dos demais, conforme comentário no próprio arquivo), alimentado por `systemHealthService.js`.
- **Fonte única da verdade de:** rastreamento do ciclo de vida de um problema identificado pela auditoria.

### `eventos_assistenciais` / `agenda_eventos_assistenciais`
- **Finalidade:** prescrição de atendimento especializado (fisioterapia, nutrição, fonoaudiologia etc.) vinculada ao Plano Assistencial, e suas sessões concretas agendadas. Cadeia: Plano Assistencial → Evento Assistencial → Agenda → Financeiro.
- **Campos principais (`eventos_assistenciais`):** `paciente_id`, `contrato_id`, `plano_id`, `tipo`, `titulo`, `frequencia_qtd`/`frequencia_periodo`, `profissional_nome`, `valor_sessao`, `data_inicio`/`data_fim`, `status` (ativo/suspenso/concluido/cancelado).
- **Campos principais (`agenda_eventos_assistenciais`):** `evento_id`, `paciente_id`, `data_hora`, `duracao_minutos`, `profissional_nome`, `status` (agendado/realizado/cancelado/falta_profissional/falta_paciente), `valor_cobrado`, `data_realizacao`.
- **Migrations relacionadas:** `011_created_eventos_assistenciais`, `012_created_agenda_eventos_assistenciais`.
- **Quem escreve/lê:** `eventosAssistenciaisService.js`; páginas `EventosAssistenciaisPage.jsx`/`AgendaEventosPage.jsx`.
- **Fonte única da verdade de:** prescrições e sessões de atendimento especializado — **hoje é uma cadeia paralela ao fluxo principal de Atendimentos/Financeiro**, sem confirmação de que `agenda_eventos_assistenciais.valor_cobrado` alimenta `recebimentos_clientes` (não identificado nenhum consumidor desse valor em `useRecebimentos.js`) — candidato a investigação (ver seção 8).

---

## 3. Domínio Comercial (Contratos / Propostas / Planos)

### `contratos`
- **Finalidade:** âncora jurídica/temporal do relacionamento comercial. Um paciente pode ter múltiplos contratos ao longo do tempo.
- **Campos principais:** `paciente_id` (obrigatório), `cliente_pagador`, `numero`, `vigencia_inicio`/`vigencia_fim`, `status` (**enum fechado**: `ativo`/`suspenso`/`encerrado` — sem valor para "cancelado"/"distratado"), `centro_custo_id`. Sprint 9 adicionou campos de **snapshot de exibição para documentos** (nunca fonte de cálculo): `valor_mensal`, `valor_diario`, `forma_cobranca`, `dia_vencimento`, `tipo_servico`, `carga_horaria`, `plantoes_mes`, `profissional_responsavel`, `cpf_responsavel_financeiro`.
- **Relacionamentos:** `pacientes`, `config_faturamento` (1:N por vigência), `planos_assistenciais`, `reajustes_contratos` (indiretamente, ver observação), `documentos_gerados`, `propostas` (origem opcional).
- **Migrations relacionadas:** `006_created_contratos`, `022_add_contrato_financeiro`.
- **Quem escreve:** `contratosService.js`, `ConfigFinanceiraPage.jsx`, `PropostaConverterModal.jsx`, `GerarContratoModal.jsx` (leitura, não escrita), `workflowExecutor.js` (`renovarContrato`, `encerrarContrato`).
- **Quem lê:** praticamente todo o domínio comercial/financeiro; `GerarContratoModal.jsx`/`documentContextBuilder.js` (snapshot Sprint 9 para PDF).
- **Fonte única da verdade de:** vigência formal, status do relacionamento comercial, número do contrato.
- **Observações:** **não tem campo `versao`** (Fase D do `PLANO_MIGRACAO_COMERCIAL.md` ainda pendente); dois handlers de workflow (`renovarContrato`, `encerrarContrato`) gravam um campo `data_fim` **que não existe neste schema** (o campo correto é `vigencia_fim`) — bug ativo confirmado, ver `ARQUITETURA_CONTRATOS.md` §4.

### `config_faturamento`
- **Finalidade:** regra de faturamento do cliente, ancorada no Contrato (não no Paciente), versionada por vigência.
- **Campos principais:** `contrato_id` (obrigatório), `base_calculo` (método de apuração: valor_fixo/por_plantao/por_hora/por_diaria/por_pacote_fechado), `ciclo` (periodicidade: mensal/quinzenal/semanal/personalizado/anual — `por_plantao` presente no enum mas **não deve ser usado**, contaminação conceitual identificada em `DEC-007`), `gatilho_data`, `valor_fixo`, `dia_emissao`/`dia_vencimento`, `regime` (antecipado/vencido), `vigencia_inicio`/`vigencia_fim`, `ativo`, `centro_custo_id`.
- **Relacionamentos:** `contratos`, `centros_custo`.
- **Migrations relacionadas:** `006_created_config_faturamento`.
- **Quem escreve:** `financeiroService.js` (DAL), `ConfigFinanceiraPage.jsx`, `PropostaConverterModal.jsx`, migration de backfill `026_backfill_config_faturamento_fase1` (TASK-101, Fase 1 aprovada).
- **Quem lê:** `financialEngine/resolver.js` (função pronta, **zero chamadores** até a Fase 2 do plano de migração conectar o motor de cálculo).
- **Fonte única da verdade de:** regra de cobrança vigente de um contrato — ainda **não é** a fonte real usada pelo motor de cálculo (ver seção 8, dívida técnica).
- **Observações:** collection "pronta mas órfã" — schema maduro, sem consumidor funcional até a Fase 2 do `PLANO_MIGRACAO_COMERCIAL.md`.

### `centros_custo`
- **Finalidade:** centro de custo transversal (cliente, profissional, despesa).
- **Campos principais:** `nome`, `codigo`, `descricao`, `ativo`.
- **Relacionamentos:** referenciado por `contratos`, `config_faturamento`, `config_pagamento`, `competencias`.
- **Migrations relacionadas:** `006_created_centros_custo`.
- **Quem escreve/lê:** `financeiroService.js`, `ConfigFinanceiraPage.jsx`.

### `competencias`
- **Finalidade:** janela real de apuração de um período comercial, independente para faturamento e pagamento.
- **Campos principais:** `tipo` (faturamento/pagamento), `label`, `data_inicio`/`data_fim`, `status` (aberta/em_apuracao/fechada), `centro_custo_id`.
- **Migrations relacionadas:** `006_created_competencias`.
- **Quem escreve/lê:** `financeiroService.js` (DAL apenas).
- **Observações:** **confirmado, por leitura de `useRecebimentos.js`, zero referências a esta coleção nem a `contrato_id`** — schema pronto, sem nenhum consumidor no motor de consolidação hoje. Candidata a "collection sem uso real" (seção 8).

### `propostas` / `proposta_itens`
- **Finalidade:** módulo comercial pré-contrato — Lead → Proposta → Negociação → Aprovação → Contrato → Paciente.
- **Campos principais (`propostas`):** `numero_proposta`, `data_emissao`, `validade`, `cliente`, `paciente_id` (opcional), `contrato_id` (preparado, opcional), `status` (rascunho/enviada/em_negociacao/aprovada/rejeitada/expirada/convertida), `valor_total`, `versao`.
- **Campos principais (`proposta_itens`):** `proposta_id`, `tipo_item` (cuidador/enfermagem/fisioterapia/nutricao/fonoaudiologia/equipamento/insumo/supervisao_enfermagem/outros), `quantidade`, `valor_unitario`, `valor_total`.
- **Migrations relacionadas:** `007_created_propostas`, `007_created_proposta_itens`, `007_add_propostas_campos`, `007_add_proposta_data_conversao`.
- **Quem escreve/lê:** `proposalsService.js`; `PropostaFormModal.jsx`, `PropostaViewModal.jsx`, `PropostaConverterModal.jsx` (conversão em paciente+contrato+config_faturamento), `useConverterProposta.js`, `usePropostas.js`.
- **Fonte única da verdade de:** pipeline comercial pré-venda.

### `planos_assistenciais` / `plano_itens`
- **Finalidade:** camada operacional entre Contrato e Escala — estrutura assistencial versionada. **Único ponto do domínio com versionamento real e funcional.**
- **Campos principais (`planos_assistenciais`):** `contrato_id`, `paciente_id`, `versao` (number), `status` (rascunho/vigente/substituido/encerrado), `vigencia_inicio`/`vigencia_fim`, `grau_complexidade`, `criticidade`, `prioridade`, `requisitos_assistenciais`.
- **Campos principais (`plano_itens`):** `plano_assistencial_id`, `natureza` (modalidade_assistencial/servico_assistencial/recurso_material), `modalidade`, `servico`, `frequencia`, `dias_semana`, `turno`, `carga_horaria`, `quantidade_profissionais`, `perfil_profissional_requerido`.
- **Migrations relacionadas:** `008_created_planos_assistenciais`, `008_created_plano_itens`, `008_add_proposta_plano`, `008_add_origem_plano_atendimentos`, `008_add_espera_turnos_atendimentos`, `009_cascade_plano_contrato`, `008_add_personalizado_plano_itens`.
- **Quem escreve:** `contratosService.js`; `PlanoFormModal.jsx`; `workflowExecutor.js` (passo `nova_versao_plano`/`substituir_plano_anterior` do workflow `RENOVACAO_CONTRATUAL`).
- **Quem lê:** `usePlanoAssistencial.js`, `escalaEngine/generator.js` (geração de escala a partir do plano).
- **Fonte única da verdade de:** o padrão de versionamento (`contrato_id`+`versao`+`status`+vigência) que `contratos` ainda não replica — referenciado como precedente em `ARQUITETURA_COMERCIAL.md` e `ARQUITETURA_CONTRATOS.md`.

### `reajustes_contratos`
- **Finalidade:** histórico de reajustes de valor.
- **Campos principais:** `paciente_id` (⚠️ não `contrato_id`), `data_reajuste`, `valor_anterior`, `valor_novo`, `observacoes`.
- **Migrations relacionadas:** `004_created_reajustes_contratos`.
- **Quem escreve:** `useReajustes.js`, `workflowExecutor.js` (`salvarReajuste`, dentro do workflow `RENOVACAO_CONTRATUAL`).
- **Quem lê:** telas de histórico de reajuste.
- **Observações:** vinculado a `paciente_id`, não a `contrato_id` — inconsistência com o resto do domínio comercial (que ancora tudo em `contrato_id`), identificada em `ARQUITETURA_COMERCIAL.md` como pendência da Fase C.

---

## 4. Domínio Financeiro

### `pagamentos_cuidadoras` / `historico_pagamentos`
- **Finalidade:** pagamento consolidado por cuidadora/mês, com histórico de lançamentos individuais.
- **Campos principais (`pagamentos_cuidadoras`):** `cuidadora_id`, `mes`, `total_atendimentos`, `total_pago`, `saldo_pagar`, `status`.
- **Campos principais (`historico_pagamentos`):** `pagamento_id`, `cuidadora_id`, `mes`, `valor_pagamento`, `data_pagamento`, `metodo_pagamento`.
- **Migrations relacionadas:** `002_created_pagamentos_cuidadoras`, `002_created_historico_pagamentos`.
- **Quem escreve/lê:** `financeiroService.js`; `usePagamentos.js`; `PagamentoFormModal.jsx`, `PagamentoHistoricoTable.jsx`; `workflowExecutor.js` (`REGISTRO_PAGAMENTO`).
- **Fonte única da verdade de:** o que já foi efetivamente pago a um profissional.

### `recebimentos_clientes`
- **Finalidade:** valor apurado e cobrado do cliente por mês.
- **Campos principais atuais:** `paciente_id`, `mes`, `valor_receber`, `total_recebido`, `saldo_receber`, `status`. Campos legados `valor_faturado`/`valor_recebido` foram removidos por saneamento (`006_saneamento_recebimentos`) — **usar sempre `valor_receber`/`total_recebido`** (ver memória `recebimentos-colunas-duplicadas`).
- **Migrations relacionadas:** `002_created_recebimentos_clientes`, `006_saneamento_recebimentos`, `018_add_campos_recebimentos`.
- **Quem escreve/lê:** `financeiroService.js`; `useRecebimentos.js` (`consolidarMes`); `RecebimentosPage.jsx`.
- **Observações:** apesar da migration de saneamento afirmar "nenhum código de produção lê os campos legados", `apps/pocketbase/pb_hooks/alerta-recebimento-vencido.pb.js` ainda referencia `valor_faturado` como fallback morto (achado de sessão anterior, `AUD-002`). Sem vínculo com `contrato_id`/`competencia_id` hoje (Fase E do plano de migração comercial, ainda pendente).

### `adiantamentos`
- **Finalidade:** adiantamento salarial ao profissional, descontado no fechamento.
- **Campos principais:** `cuidadora_id`, `data`, `valor_adiantamento`, `observacoes`.
- **Migrations relacionadas:** `002_created_adiantamentos`.
- **Quem escreve/lê:** `financeiroService.js`; `useAdiantamentos.js` (`calculateSalarioAtendimentos` — usa snapshot do Atendimento, `DEC-004`); `AdiantamentoFormModal.jsx`.

### `despesas`
- **Finalidade:** despesas administrativas gerais (não ligadas a paciente/cuidadora específicos).
- **Campos principais:** `data`, `categoria` (uniformes/transporte/materiais_insumos/administrativo/manutencao/impostos_taxas/outros), `descricao`, `valor`, `forma_pagamento`.
- **Migrations relacionadas:** `004_created_despesas`, `009_update_categorias_despesas`, `010_add_recorrente_despesas`, `010_add_despesa_recorrente_alerta`.
- **Quem escreve/lê:** `financeiroService.js`; `useDespesas.js`; `DespesaFormModal.jsx`; `useFluxoCaixa.js` (consolidação de fluxo de caixa).

### `config_pagamento`
- **Finalidade:** regra de pagamento do profissional (quando/como paga) — o **valor** por paciente/turno continua em `profissional_clientes`.
- **Campos principais:** espelha `config_faturamento` do lado do profissional — `profissional_id`, `base_calculo`, `ciclo`, `gatilho_data`, `valor_fixo`, `forma_calculo`, `vigencia_inicio`/`vigencia_fim`, `ativo`, `centro_custo_id`.
- **Migrations relacionadas:** `006_created_config_pagamento`.
- **Quem escreve/lê:** `cuidadorasService.js`.
- **Observações:** mesmo padrão e mesmo risco de "schema pronto, consumidor a confirmar" que `config_faturamento` — não verificado nesta rodada se `usePagamentos.js` já lê esta coleção ou se ainda depende só de `profissional_clientes`/`cuidadoras` (candidato a investigação futura).

---

## 5. Domínio Documental (Document Engine)

### `templates` / `template_versoes`
- **Finalidade:** template de documento (contrato, recibo etc.) com placeholders, e histórico de versões anteriores.
- **Quem escreve/lê:** `templatesService.js` (`templates`); `DocumentEngine.criarVersaoTemplate()` grava `template_versoes` automaticamente antes de sobrescrever o conteúdo ativo.
- **Migrations relacionadas:** `020_created_templates`, `021_created_template_versoes`, `022_seed_template_contrato`, `021_fix_template_conteudo_nolimit`, `021_fix_conteudo_max_definitive`.

### `documentos_gerados` / `doc_historico`
- **Finalidade:** documento efetivamente gerado, com snapshot completo (contexto + conteúdo do template no momento da geração) e máquina de estados própria (8 estados: rascunho→gerado→em_revisao→aprovado→pdf_gerado→assinado→arquivado, +cancelado terminal).
- **Campos principais:** `template_id`, `titulo`, `conteudo_gerado`, `dados_snapshot` (JSON), `status`, `paciente_id`, `profissional_id`, `contrato_id`, `versao`, `versao_template`, `template_nome_snapshot`, `template_content_snapshot`.
- **Migrations relacionadas:** `020_created_documentos_gerados`, `020_created_doc_historico`, `021_update_doc_workflow`, `021_add_versioning_doc_gerados`.
- **Quem escreve:** exclusivamente `DocumentEngine.generate()`/`transicionarEstado()` — regra arquitetural explícita no próprio código-fonte ("Todo documento deve ser gerado exclusivamente por DocumentEngine.generate()").
- **Quem lê:** `useDocGerados.js`, `useContratoDocumentos.js`, `GestaoDocumentosPage.jsx`, `DocumentoViewer.jsx`.
- **Fonte única da verdade de:** o conteúdo e o histórico de qualquer documento formal gerado pelo sistema — snapshot imutável, não recalcula retroativamente se o template mudar depois.

---

## 6. Governança / Estado Operacional / Sistema

### `estados_paciente`, `estados_contrato`, `estados_plano_assistencial`, `estados_escala`, `estados_atendimento`
- **Finalidade:** catálogo administrável de estados possíveis por entidade (nome, código, descrição, cor, ícone, flags `permite_gerar_escala`/`permite_documentos`/`permite_faturamento`/`permite_pagamentos`/`permite_alertas`), lido pelo Operational State Engine (OSE).
- **Alcance real das flags (medido no C23/C26):** nenhuma das cinco tem leitor executado hoje. `permite_gerar_escala` seria lido por `podeGerarEscala`, que está apenas importado em `hooks/useGerarEscala.js:17` e nunca é chamado. `permite_documentos` perdeu o único leitor no C26 (PD-03, `podeGerarDocumento` removida); `permite_faturamento` e `permite_pagamentos` nunca tiveram call site. O catálogo é hoje descritivo, não um gate efetivo.
- **Migrations relacionadas:** `025_operational_state_collections` (cria as 5 de uma vez, com seeds).
- **Quem escreve/lê:** `lib/operationalStateEngine/resolver.js` e `rules.js` (acesso direto via `pb.collection()`, permitido pois Engines são exemptas da regra de DAL exclusivo por Service).
- **Observações:** **`estados_atendimento` não tem nenhuma referência em `apps/web/src` além da própria migration** — candidata forte a "collection sem uso real" (seção 8). `estados_plano_assistencial`/`estados_escala` só aparecem em `resolver.js` e em `BackupPage.jsx` (esta última provavelmente apenas por ser uma listagem genérica de todas as coleções para backup, não um consumo funcional).

### `alertas`
- **Finalidade:** alertas gerados automaticamente (via `pb_hooks`) sobre eventos financeiros/operacionais.
- **Campos principais:** `tipo` (pagamento_cuidadora/recebimento_cliente/adiantamento/margem_baixa), `descricao`, `status` (ativo/resolvido).
- **Migrations relacionadas:** `001_created_alertas`, `004_add_documento_tipo_alertas`, `007_add_escala_tipos_alertas`.
- **Quem escreve:** hooks em `apps/pocketbase/pb_hooks/` (`alerta-adiantamento-lancado.pb.js`, `alerta-margem-baixa.pb.js`, `alerta-pagamento-pendente.pb.js`, `alerta-recebimento-vencido.pb.js`, `alerta-escala.pb.js`) — **server-side**, disparados por eventos do PocketBase, não pela aplicação React.
- **Quem lê:** `alertasService.js`, `useAlertas.js`/`useAlerts.js`, `AlertasPage.jsx`, `AlertCard.jsx`.

### `users`
- **Finalidade:** coleção de autenticação padrão do PocketBase — usuários do sistema.
- **Migrations relacionadas:** `create_superuser`, `004_add_role_users`, `019_rbac_roles_and_rules`.
- **Quem escreve/lê:** `usuariosService.js`; `AuthContext`; `RoleGuard.jsx`/`ProtectedRoute.jsx` (controle de acesso por `role`).

---

## 7. Observações gerais sobre o padrão de schema

Praticamente todas as coleções criadas a partir da Sprint "FASE 1" do domínio comercial (`contratos`, `config_faturamento`, `config_pagamento`, `centros_custo`, `competencias`, `planos_assistenciais`, `plano_itens`) seguem um padrão consistente de campos de auditoria (`origem`, `criado_por`, `observacoes`, `created`, `updated`) e regra de acesso uniforme (`@request.auth.id != ''` para todas as operações) — não há regras de acesso por papel (`role`) a nível de coleção, o controle de acesso por papel é feito na camada de aplicação (`RoleGuard`, `permissions.js`), não no PocketBase.

---

## Apêndice — Inventário de Coleções

> **Conteúdo consolidado a partir de:** `INVENTARIO_COLECOES.md` (Sprint H2, 26/06/2026 — anterior a este documento). Traz uma visão complementar por criticidade/módulo e uma lista de campos depreciados e oportunidades de simplificação não repetidas acima.

# INVENTÁRIO DE COLEÇÕES POCKETBASE — SALUTIS CARE OS

> **Sprint H2 — Auditoria Arquitetural**
> Data: 26/06/2026 | Tipo: Diagnóstico — sem alterações de código

---

## LEGENDA

| Campo | Significado |
|---|---|
| Consumers | Quantos hooks/pages/services acessam via `pb.collection()` |
| Relações | Collections referenciadas por campos `relation` |
| Criticidade | Impacto operacional se a collection falhar |

---

## TABELA COMPLETA DE COLEÇÕES

### MÓDULO: CORE OPERACIONAL

| Collection | Finalidade | Consumers | Relações | Criticidade |
|---|---|---|---|---|
| `pacientes` | Cadastro de pacientes com dados clínicos, financeiros e de contato | Alto (~10) | contratos, planos_assistenciais, atendimentos, documentos_gerados | 🔴 Crítica |
| `cuidadoras` | Cadastro de profissionais cuidadoras com dados financeiros e documentação | Alto (~8) | profissional_clientes, atendimentos, pagamentos_cuidadoras, adiantamentos, documentos_cuidadoras | 🔴 Crítica |
| `atendimentos` | Registros de plantões diários (escala realizada) | Muito alto (~12) | pacientes, cuidadoras, profissional_clientes | 🔴 Crítica |
| `escalas_padrao` | Escala modelo por paciente (grade semanal de referência) | Médio (3) | pacientes, cuidadoras | 🟠 Alta |
| `profissional_clientes` | Vínculo entre profissional e paciente (alocação) | Médio (3) | cuidadoras, pacientes | 🟠 Alta |

### MÓDULO: FINANCEIRO

| Collection | Finalidade | Consumers | Relações | Criticidade |
|---|---|---|---|---|
| `recebimentos_clientes` | Controle de recebimento mensal por paciente | Alto (5) | pacientes | 🔴 Crítica |
| `pagamentos_cuidadoras` | Controle de pagamento mensal por cuidadora | Alto (5) | cuidadoras | 🔴 Crítica |
| `adiantamentos` | Adiantamentos salariais de cuidadoras | Médio (4) | cuidadoras | 🟠 Alta |
| `despesas` | Despesas administrativas e operacionais | Médio (3) | — | 🟡 Média |
| `historico_pagamentos` | Histórico de movimentações de pagamento | Baixo (1) | pagamentos_cuidadoras | 🟡 Média |
| `competencias` | Competências financeiras (meses de referência) | Baixo (1) | — | 🟡 Média |
| `centros_custo` | Centros de custo para categorização financeira | Baixo (1) | — | 🟢 Baixa |
| `config_faturamento` | Parâmetros de faturamento por paciente | Médio (2) | pacientes | 🟠 Alta |
| `config_pagamento` | Parâmetros de pagamento por cuidadora | Médio (2) | cuidadoras | 🟠 Alta |

### MÓDULO: COMERCIAL

| Collection | Finalidade | Consumers | Relações | Criticidade |
|---|---|---|---|---|
| `propostas` | Propostas comerciais | Médio (4) | pacientes | 🟠 Alta |
| `proposta_itens` | Itens/serviços de cada proposta | Médio (3) | propostas | 🟡 Média |
| `contratos` | Contratos de prestação de serviço | Alto (6) | pacientes, centro_custo_id | 🔴 Crítica |
| `reajustes_contratos` | Histórico de reajustes de contrato | Baixo (1) | contratos | 🟡 Média |

### MÓDULO: ASSISTENCIAL

| Collection | Finalidade | Consumers | Relações | Criticidade |
|---|---|---|---|---|
| `planos_assistenciais` | Planos de cuidado por paciente | Médio (4) | pacientes, contratos | 🟠 Alta |
| `plano_itens` | Itens do plano assistencial | Médio (3) | planos_assistenciais | 🟡 Média |
| `pendencias_operacionais` | Pendências geradas automaticamente | Baixo (1) | — | 🟡 Média |
| `eventos_assistenciais` | Eventos clínicos registrados | Baixo (2) | pacientes, cuidadoras | 🟡 Média |
| `agenda_eventos_assistenciais` | Agenda de eventos assistenciais | Baixo (2) | eventos_assistenciais, pacientes | 🟡 Média |

### MÓDULO: DOCUMENTOS

| Collection | Finalidade | Consumers | Relações | Criticidade |
|---|---|---|---|---|
| `templates` | Templates de documentos (HTML com placeholders) | Médio (4) | — | 🟠 Alta |
| `template_versoes` | Versões históricas de templates | Baixo (1) | templates | 🟡 Média |
| `documentos_gerados` | Documentos gerados a partir de templates | Médio (5) | templates, pacientes, cuidadoras, contratos | 🟠 Alta |
| `doc_historico` | Histórico de ações sobre documentos gerados | Baixo (2) | documentos_gerados | 🟡 Média |
| `documentos_cuidadoras` | Documentos pessoais de cuidadoras (certidões, etc.) | Médio (3) | cuidadoras | 🟡 Média |

### MÓDULO: SISTEMA

| Collection | Finalidade | Consumers | Relações | Criticidade |
|---|---|---|---|---|
| `alertas` | Alertas operacionais gerados por hooks | Médio (4) | — | 🟡 Média |
| `users` | Usuários do sistema com role RBAC | Baixo (2) | — | 🔴 Crítica (autenticação) |

---

## RESUMO

| Módulo | Coleções | Criticidade dominante |
|---|---|---|
| Core Operacional | 5 | 🔴 Crítica |
| Financeiro | 9 | 🔴 Crítica |
| Comercial | 4 | 🟠 Alta |
| Assistencial | 5 | 🟡 Média |
| Documentos | 5 | 🟠 Alta |
| Sistema | 2 | 🔴 Crítica |
| **Total** | **30** | — |

---

## CAMPOS DEPRECIADOS / DE ATENÇÃO

### `atendimentos.cuidadora_id`
Removido na migration `1781321554`. Substituído por `cuidadora_diurno_id` e `cuidadora_noturno_id`. Verificar se há código legado ainda referenciando `cuidadora_id` diretamente.

### `atendimentos.turno`
Removido na migration `1781321552`. Substituído por campos diurno/noturno separados. Mesma atenção.

### `pacientes` — campos financeiros no cadastro
`valor_diario` presente desde a migration inicial, mas hoje os valores financeiros corretos estão em `config_faturamento` e `contratos`. Pode haver inconsistência entre os dois.

### `alertas.data_criacao` vs `alertas.created`
Dois campos de data na collection de alertas: `data_criacao` (manual) e `created` (PocketBase automático). Duplicação — `data_criacao` pode ser removido.

---

## OPORTUNIDADES DE SIMPLIFICAÇÃO

1. **Eliminar `competencias`** se o campo `mes` de string (ex: "2026-06") for suficiente para categorizar recebimentos e pagamentos — verificar uso real.
2. **`historico_pagamentos` vs `adiantamentos`** — avaliar se o histórico de pagamentos poderia ser um filtro em `adiantamentos`.
3. **`alertas`** — hoje gerada por hooks do PocketBase e também consultada diretamente. A falta de TTL (tempo de vida) dos alertas pode causar acúmulo indefinido.
4. **`pendencias_operacionais`** — verificar se é gravada no banco ou calculada em memória em cada acesso.

