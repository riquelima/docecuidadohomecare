/// <reference path="../pb_data/types.d.ts" />
//
// Migration 158 — Telemetria de Plataforma (EPIC-ARCH-002, Fase 0)
//
// Cria a coleção `telemetry_events` — infraestrutura de telemetria de uso,
// genérica e transversal ao Salutis Care OS (não exclusiva de nenhum módulo
// de negócio). Aberta sob ADR-D028 (ver docs/architecture/ADR_INDEX.md);
// especificação completa em
// docs/architecture/document-platform/EPIC-021_FASE0_TELEMETRIA_BASELINE.md
// (Revisão 2, aprovada) e docs/governanca/anexos/EPIC-ARCH-002_TELEMETRIA_PLATAFORMA.md.
//
// Diferença de propósito em relação a `settings_audit` (migration 063+065):
// `settings_audit` responde "quem alterou o sistema" (auditoria de mudança
// de configuração, leitura restrita a admin). `telemetry_events` responde
// "como o sistema é usado" (telemetria de produto) — domínios paralelos,
// nenhum substitui o outro.
//
// Modelo: envelope indexável (event_name, module, categoria, origem,
// occurred_at, entity_type, entity_id, actor_id) + payload (JSON, snapshot
// completo do evento — inclui de novo categoria/origem por completude,
// mais qualquer detalhe específico do event_name, sem exigir alteração de
// schema a cada novo caso). Ver "Nota de reconciliação" na especificação
// de Fase 0 — separação de responsabilidades confirmada pelo PO.
//
// `categoria` e `origem` são genéricos por desenho: no domínio documental
// (primeiro consumidor, EPIC-021/022/023) representam classificação de
// documento e proveniência do motor (legado|sdp); um módulo futuro (ex.:
// Leads/CRM) pode usar esses mesmos campos com outro significado de
// domínio, sem exigir uma nova coluna.
//
// Escrita (create) fire-and-forget pelo caller (ver telemetryService.js) —
// uma falha de gravação aqui nunca pode bloquear a ação real do usuário.
// Coleção é append-only: updateRule e deleteRule nulos (nenhum evento é
// editado ou removido após criado — mesma semântica de `settings_audit` e
// `timeline_events`).
//
// Minimização de dado (§4.4 da especificação de Fase 0): nenhum evento
// deve carregar texto de documento, dado clínico ou identificador direto
// de paciente/cuidadora. Não é validado estruturalmente aqui (é uma regra
// de uso do chamador) — o limite de tamanho do payload (16KB) é a única
// blindagem estrutural, para tornar abuso óbvio antes de virar hábito.
//
// Compatibilidade: coleção aditiva, sem impacto em coleções existentes.
// Reversível via down().

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.id != '' && @request.auth.role = 'admin'";

  const usuarios = app.findCollectionByNameOrId("users");

  const col = new Collection({
    "id":         "pbc_telemetry_events",
    "name":       "telemetry_events",
    "type":       "base",
    "system":     false,
    "listRule":   ADMIN,   // leitura restrita — mesmo padrão de settings_audit.
                            // Nota: hoje só o role "admin" existe com esse nível
                            // de acesso amplo (roles válidos: admin | gerencial |
                            // operacional, migration 019). Ampliar para incluir
                            // "gerencial" é troca de uma linha, se decidido depois.
    "viewRule":   ADMIN,
    "createRule": AUTH,    // qualquer autenticado pode registrar o próprio evento
                            // de uso (via telemetryService, nunca direto da UI)
    "updateRule": null,    // append-only — nenhum evento é editado após criado
    "deleteRule": null,    // append-only — nenhum evento é removido
    "indexes": [
      "CREATE INDEX `idx_te_event_name`   ON `telemetry_events` (`event_name`)",
      "CREATE INDEX `idx_te_module`       ON `telemetry_events` (`module`)",
      "CREATE INDEX `idx_te_categoria`    ON `telemetry_events` (`categoria`)",
      "CREATE INDEX `idx_te_origem`       ON `telemetry_events` (`origem`)",
      "CREATE INDEX `idx_te_occurred_at`  ON `telemetry_events` (`occurred_at`)",
      // Composto — serve diretamente a query decisória do gate do EPIC-023
      // (Fase 0 §7): aggregateTelemetryEvents({ eventName, groupBy: ['origem','categoria'] })
      "CREATE INDEX `idx_te_gate` ON `telemetry_events` (`event_name`,`origem`,`categoria`)"
    ],
    "fields": [
      {
        "id": "text_te_event_name", "name": "event_name", "type": "text",
        "required": true, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 100, "pattern": ""
      },
      {
        "id": "text_te_event_version", "name": "event_version", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 20, "pattern": ""
      },
      {
        "id": "date_te_occurred_at", "name": "occurred_at", "type": "date",
        "required": false, "presentable": false, "system": false, "hidden": false
      },
      {
        "id": "text_te_module", "name": "module", "type": "text",
        "required": true, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 100, "pattern": ""
      },
      {
        "id": "text_te_categoria", "name": "categoria", "type": "text",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 100, "pattern": ""
      },
      {
        "id": "text_te_origem", "name": "origem", "type": "text",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 100, "pattern": ""
      },
      {
        "id": "text_te_entity_type", "name": "entity_type", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 100, "pattern": ""
      },
      {
        "id": "text_te_entity_id", "name": "entity_id", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 100, "pattern": ""
      },
      {
        "id": "rel_te_actor_id", "name": "actor_id", "type": "relation",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "cascadeDelete": false, // evento histórico sobrevive à exclusão do usuário
        "collectionId": usuarios.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "id": "json_te_payload", "name": "payload", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 16384 // ~16KB — metadado de uso, nunca documento/dado clínico (§4.4)
      },
      {
        "id": "autodate_te_created", "name": "created", "type": "autodate",
        "onCreate": true, "onUpdate": false, "presentable": false, "system": false
      }
    ]
  });
  app.save(col);

  console.log("[158] telemetry_events criada — infraestrutura de telemetria transversal (EPIC-ARCH-002).");

}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("telemetry_events")); } catch (e) {
    console.log("[158 rollback] telemetry_events:", e.message);
  }
});
