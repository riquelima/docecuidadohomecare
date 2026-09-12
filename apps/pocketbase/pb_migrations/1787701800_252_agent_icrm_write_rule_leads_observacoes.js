/// <reference path="../pb_data/types.d.ts" />
//
// Missao 042, Gate 5 (ICRM Write RBAC — Database Enforcement). Ate esta migration,
// `leads.updateRule` (migration 039) exigia `role=admin/comercial/coordenacao` — a conta tecnica
// do ICRM (`is_agente_icrm=true`, migration 245) nunca tem campo `role`, entao NUNCA passava,
// mesmo depois de `icrmScope.js` ja declarar `leads:['read','update']` (Missao 041, Frente B).
// A migration 248 (Missao 033) so estendeu `listRule`/`viewRule` para o ICRM — deliberadamente
// "read-only nesta etapa", ANTES de a Missao 041 propor a primeira escrita real. Esta migration
// fecha esse gap para UPDATE, e SOMENTE para UPDATE (nunca create/delete) — ver
// docs/ai/DECISIONS.md §120 e docs/ai/ISA-GOVERNED-WRITE.md para o diagnostico completo do 404
// (Gate 5) que motivou esta correcao.
//
// PADRAO DE ALTERACAO SEGURO (identico as migrations 221/225/248): le a rule atual em tempo de
// execucao e envolve como `(regra_atual) || (regra_do_agente)` — nenhuma regra humana existente e
// removida ou reordenada. Idempotente: se a regra ja contiver o marcador do agente, nao duplica.
//
// DEFESA DE CAMPO (o requisito adicional desta missao, alem do padrao da 248): a regra do agente
// exige que `observacoes` esteja presente no corpo (`@request.body.observacoes:isset = true`) E
// que NENHUM outro campo real de `leads` esteja presente (`@request.body.<campo>:isset = false`
// para cada campo da lista abaixo) — sintaxe `:isset` ja usada e comprovada neste mesmo
// repositorio em `1787500000_230_academia_hardening_seguranca.js`, nunca inventada aqui.
// `timeline` fica DE FORA da lista de negados porque `leadService.js::atualizarLead` SEMPRE
// recalcula e envia `timeline` junto do patch (`{ ...patch, timeline }`) — negar `timeline`
// quebraria a UNICA chamada real que esta regra deveria liberar.
//
// LIMITE HONESTO DESTA DEFESA (documentado, nunca escondido — ver docs/ai/DECISIONS.md §120,
// D-40x): a lista abaixo foi extraida EMPIRICAMENTE do schema real de `leads` (todos os campos
// nao-sistema de um record real, menos `observacoes`/`timeline`) num PocketBase 0.38.0 isolado de
// teste, apos aplicar todas as 327 migrations existentes ate esta. Ela NAO se atualiza sozinha:
// qualquer migration futura que adicione um campo a `leads` PRECISA adicionar esse campo aqui
// tambem, ou a defesa de campo passa a negar silenciosamente uma escrita que deveria ser permitida
// para humanos (fail-closed — nunca fail-open; um campo esquecido aqui bloqueia demais, nunca de
// menos, porque esta clausula so afeta o RAMO do agente ICRM, nunca `role=admin/comercial/
// coordenacao`). Nenhuma automacao de sincronia com o schema existe hoje — fica registrado como
// obrigacao de revisao manual em qualquer migration futura que faça `expand_leads`/adicione campo,
// e como item de cobertura de teste futura (Missao 042, Gate 19/20 — Test Matrix expandida).
migrate((app) => {
  const AGENT_MARK = "@request.auth.is_agente_icrm = true";

  // Todo campo REAL de `leads` hoje, exceto `observacoes` (unico permitido) e `timeline`
  // (sempre reenviado por `leadService.js::atualizarLead`, nunca deve ser negado aqui). Extraido
  // do schema real (ver comentario acima) — NAO gerado a partir desta lista, e o inverso.
  const CAMPOS_NEGADOS_PARA_AGENTE = [
    "codigo", "nome", "telefone", "whatsapp", "email", "cidade", "estado", "origem",
    "responsavel_id", "status", "temperatura", "tags",
    "data_primeiro_contato", "data_ultimo_contato", "proximo_followup",
    "estudo_comercial_id",
    "bairro", "campanha", "cliente_id", "concorrente_atual", "condicoes_clinicas",
    "diagnostico_principal", "endereco_cep", "endereco_complemento", "endereco_logradouro",
    "endereco_numero", "endereco_referencia", "expectativa_financeira",
    "objetivo_atendimento", "objetivo_atendimento_complemento",
    "objetivo_atendimento_complemento_validado_em", "objetivo_atendimento_complemento_validado_por",
    "objetivo_atendimento_id", "objetivo_atendimento_versao", "observacoes_clinicas",
    "paciente_altura", "paciente_data_nascimento", "paciente_nome", "paciente_peso",
    "paciente_sexo", "previsao_inicio", "quem_indicou",
    "responsavel_cpf", "responsavel_email", "responsavel_nome", "responsavel_parentesco",
    "responsavel_telefone", "responsavel_whatsapp",
    "tipo_atendimento", "urgencia", "valor_atualmente_pago",
  ];

  const clausulaCampoUnico = "@request.body.observacoes:isset = true"
    + CAMPOS_NEGADOS_PARA_AGENTE.map((campo) => ` && @request.body.${campo}:isset = false`).join("");
  const AGENT_WRITE_MARK = `(${AGENT_MARK} && ${clausulaCampoUnico})`;

  try {
    const col = app.findCollectionByNameOrId("leads");
    const atual = col.updateRule;
    if (atual && atual.indexOf(AGENT_MARK) !== -1) {
      console.log("[252] leads.updateRule ja contem a clausula do agente ICRM — idempotente, nada a fazer.");
      return;
    }
    col.updateRule = atual ? `(${atual}) || ${AGENT_WRITE_MARK}` : AGENT_WRITE_MARK;
    app.save(col);
    console.log("[252] leads.updateRule estendida para o agente ICRM (somente campo 'observacoes').");
  } catch (e) {
    console.warn("[252] ERRO em 'leads': " + e.message);
  }
}, (app) => {
  const AGENT_MARK = "@request.auth.is_agente_icrm = true";

  function stripAgentUpdateClause(ruleStr) {
    if (!ruleStr) return ruleStr;
    // Remove exatamente o padrao " || (<AGENT_MARK> && ...)" adicionado por esta migration,
    // preservando a regra humana original entre parenteses (mesmo padrao de reversao da 248).
    const idx = ruleStr.indexOf(` || (${AGENT_MARK}`);
    if (idx === -1) return ruleStr;
    let r = ruleStr.slice(0, idx);
    const m = r.match(/^\((.*)\)$/);
    return m ? m[1] : r;
  }

  try {
    const col = app.findCollectionByNameOrId("leads");
    col.updateRule = stripAgentUpdateClause(col.updateRule);
    app.save(col);
  } catch (e) { console.warn("[252:down] ERRO em 'leads': " + e.message); }
});
