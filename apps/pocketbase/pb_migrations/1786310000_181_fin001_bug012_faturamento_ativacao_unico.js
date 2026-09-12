/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 181 — GO-LIVE-BLOCKER-FIN-001 (fechamento de FIN-001/BUG-012)
 *
 * BUG-012, registrado no Backlog Oficial Consolidado §2.4/§6: ativação de
 * Contrato (WF-021 ATIVACAO_CONTRATO) podia concluir com sucesso aparente
 * sem nunca criar `config_faturamento`/`competencia` inicial — "Dashboard
 * financeiro zera silenciosamente". Causa raiz real (confirmada por leitura
 * de código + reprodução real nesta sessão): as etapas `criar_config_
 * faturamento` e `criar_competencia_inicial` eram declaradas `opcional:true`
 * em workflowDefinitions.js — qualquer exceção nelas (validação, rede,
 * concorrência, bug futuro) era convertida em `resultadoAviso` (WFW002),
 * nunca abortava o workflow, e o aviso acumulado em `ctx._avisos` nunca era
 * lido por `useContratos.ativarContrato` nem exibido na UI. Resultado:
 * Cliente/Paciente/Plano criados, Contrato "Vigente", e ZERO configuração de
 * faturamento — silenciosamente. A correção de código (mesma sessão) torna
 * as duas etapas obrigatórias, com rollback próprio, igual ao padrão já
 * usado por `criar_cliente`/`criar_paciente`/`criar_plano_assistencial`.
 *
 * Esta migration fecha a janela de concorrência residual da mesma família de
 * CONC-001/CONC-004/CRM-001-G13 (mesma técnica, migrations 177/180): o guard
 * de status em `ativarContratoWF` já é documentado no próprio código (BUG-
 * COM-013) como "não é uma trava atômica de banco" — 2 chamadas simultâneas
 * de ativação do MESMO contrato podiam, em teoria, criar 2
 * `config_faturamento` ativos ou 2 `competencias` de ativação para o mesmo
 * contrato. Índices únicos parciais como trava atômica de última linha:
 *
 * - `idx_cf_contrato_ativo_unique` em `config_faturamento(contrato_id)
 *   WHERE ativo=true` — no máximo 1 config de faturamento ATIVA por
 *   contrato a qualquer momento (configs históricas inativas, se um dia
 *   existirem, não colidem).
 * - `idx_comp_origem_ativacao_unique` em `competencias(origem) WHERE origem
 *   LIKE 'ativacao_contrato:%'` — reaproveita a própria chave de rastreio já
 *   usada pela checagem de idempotência de `criarCompetenciaInicialWF`
 *   (`origem: 'ativacao_contrato:' + contratoId`, única por contrato por
 *   construção); não afeta nenhuma outra linha de `competencias` (outras
 *   origens, ex.: 'proposta'/'substituicao'/'versao', ficam fora do escopo
 *   do índice parcial).
 *
 * Puramente aditiva — nenhum campo, dado ou índice existente é alterado ou
 * removido.
 */
migrate((app) => {
  const configFaturamento = app.findCollectionByNameOrId("config_faturamento");
  configFaturamento.addIndex("idx_cf_contrato_ativo_unique", true, ["contrato_id"], "ativo = true");
  app.save(configFaturamento);

  const competencias = app.findCollectionByNameOrId("competencias");
  competencias.addIndex("idx_comp_origem_ativacao_unique", true, ["origem"], "origem LIKE 'ativacao_contrato:%'");
  return app.save(competencias);
}, (app) => {
  const configFaturamento = app.findCollectionByNameOrId("config_faturamento");
  configFaturamento.removeIndex("idx_cf_contrato_ativo_unique");
  app.save(configFaturamento);

  const competencias = app.findCollectionByNameOrId("competencias");
  competencias.removeIndex("idx_comp_origem_ativacao_unique");
  return app.save(competencias);
});
