/// <reference path="../pb_data/types.d.ts" />
// ADR-LIFECYCLE-001 (07/08/2026) — Unificação do Ciclo de Vida dos Atendimentos.
//
// Causa raiz reconciliada (ver OPS-LIFECYCLE-001, BPS-ENC-001, CERT-X01 §4):
// pelo menos 5 workflows (ALTA_PACIENTE, OBITO_PACIENTE, CANCELAMENTO_CONTRATO,
// SUSPENSAO_PACIENTE, REATIVACAO_PACIENTE) e o competenciaResolver já liam/
// escreviam um campo `atendimentos.status` que nunca existiu em nenhuma
// migration — falha silenciosa (HTTP 400 engolido em catch) ou gravação
// descartada (campo fora do schema). O catálogo `estados_atendimento` (OSE,
// migration 025) já existia, completo e correto, mas 100% órfão.
//
// Esta migration cria o único campo que faltava para religar as 4 peças já
// construídas (OSE, Workflow Engine, Competência, Domain Events) — aditiva,
// não destrutiva, reversível. Nenhum dado existente é alterado: ausência de
// valor é interpretada como "previsto" pela camada de aplicação
// (resolverEstadoAtendimento), exatamente como já ocorre para
// pacientes.estado_operacional (ESTADO_PADRAO).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");

  if (collection.fields.getByName("estado")) {
    console.log("[174-estado-atendimentos] atendimentos.estado já existe, ignorando.");
    return;
  }

  // Vocabulário oficial único (ADR-LIFECYCLE-001 §2) — idêntico aos códigos
  // já seedados em estados_atendimento (migration 025). Não requerido: campo
  // vazio é uma leitura válida (fallback "previsto" na camada de aplicação).
  const ESTADOS_ATENDIMENTO_VALUES = [
    "previsto", "confirmado", "em_andamento", "finalizado", "cancelado", "glosado",
  ];

  collection.fields.add(new Field({
    "id": "select_at_estado",
    "name": "estado",
    "type": "select",
    "required": false,
    "presentable": false,
    "system": false,
    "hidden": false,
    "maxSelect": 1,
    "values": ESTADOS_ATENDIMENTO_VALUES,
  }));

  try { app.save(collection); }
  catch (e) { console.error("[174-estado-atendimentos] Erro ao salvar atendimentos:", e); throw e; }

  console.log("[174-estado-atendimentos] atendimentos.estado criado (6 valores, vocabulário oficial ADR-LIFECYCLE-001).");
}, (app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  try { collection.fields.removeByName("estado"); } catch (e) {}
  app.save(collection);
});
