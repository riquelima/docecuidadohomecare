/// <reference path="../pb_data/types.d.ts" />
// Sprint Fluxo 001 (CRM → Proposta → Contrato) — Migration 082
//
// DIAGNÓSTICO: a conversão de Proposta em Contrato (workflow CONVERSAO_PROPOSTA,
// WF-002 v3.0.0, ADR-D032) cria o Contrato ANTES de existir Paciente — o
// Paciente só nasce depois, quando o Contrato é Ativado (ATIVACAO_CONTRATO,
// WF-021), que então preenche `contratos.paciente_id` via update(). Esse
// desenho já está implementado em `criarContratoRascunhoWF` (workflowExecutor.js,
// grava `paciente_id: null` de propósito, com comentário explícito "Paciente
// ainda não existe").
//
// Só que o campo `paciente_id` continuava `required: true` no schema desde a
// criação da collection (migration 006) — NUNCA foi relaxado quando o desenho
// mudou para "Contrato nasce antes do Paciente" (ADR-D032). Resultado: toda
// conversão de Proposta em Contrato falhava com "Failed to create record."
// (erro genérico do PocketBase para violação de required), sem exceção.
//
// Correção: tornar `paciente_id` opcional no schema, alinhando-o ao desenho
// já implementado no código. Não afeta contratos existentes (todos já têm
// paciente_id preenchido) — apenas passa a permitir a criação sem ele.
migrate((app) => {
  const col = app.findCollectionByNameOrId("contratos");

  const campo = col.fields.getByName("paciente_id");
  if (!campo) {
    console.error("[082] Campo 'paciente_id' não encontrado em 'contratos'.");
    return;
  }
  if (campo.required === false) {
    console.log("[082] 'paciente_id' já é opcional — nada a fazer.");
    return;
  }

  campo.required = false;
  app.save(col);
  console.log("[082] 'contratos.paciente_id' agora é opcional (alinhado ao ADR-D032 — Paciente nasce só na Ativação do Contrato).");
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("contratos");
    const campo = col.fields.getByName("paciente_id");
    if (campo) {
      campo.required = true;
      app.save(col);
      console.log("[082] Revertido: 'contratos.paciente_id' voltou a ser obrigatório.");
    }
  } catch (e) {
    console.error("[082] Revert falhou:", e.message);
  }
});
