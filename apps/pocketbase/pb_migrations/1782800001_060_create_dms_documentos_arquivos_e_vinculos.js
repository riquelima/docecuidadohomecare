/// <reference path="../pb_data/types.d.ts" />
//
// Migration 060 - Sprint 11 (Gestao Documental / DMS), Fase 1
//
// Cria a base de dados do modulo documental central, conforme decisao do
// usuario registrada em DECISOES_PENDENTES.md item 23 / PROPOSTA_ARQUITETURA_DMS.md:
//
//   1. Modelo de vinculo HIBRIDO: entidades de alto volume (Paciente,
//      Profissional, Contrato) continuam com relation fixa direto na
//      collection do documento (mesmo padrao de documentos_gerados,
//      migration 020) - expand nativo, integridade referencial real.
//      Entidades de baixo volume ou futuras (PAD/Plano Assistencial, Empresa,
//      Colaborador, Cliente, e qualquer modulo que vier depois) usam a nova
//      collection generica documento_vinculos, para nunca mais precisar de
//      uma migration so para adicionar mais uma coluna de relacao.
//
//   2. Documento GERADO (HTML/template) e documento ANEXADO (upload de
//      arquivo) permanecem em collections SEPARADAS por ora - documentos_gerados
//      nao e tocada nesta migration (zero risco para o fluxo de Contratos ja
//      homologado em producao). Esta migration cria documentos_arquivos
//      exclusivamente para upload (RG, CPF, CNH, comprovante de residencia,
//      cartao SUS, documentos medicos, prescricoes, exames, certificados,
//      documentos profissionais/internos).
//
// Ciclo de status adotado (TAREFA 4 da Sprint 11 - mesmo vocabulario pedido
// pelo usuario, alinhado a maquina de 8 estados que documentos_gerados ja
// usa, mas simplificado para o vocabulario de 6 pedido):
//   rascunho -> em_revisao -> aprovado -> assinado -> vigente -> arquivado
//   (+ cancelado, valvula de seguranca, mesmo padrao de documentos_gerados)
//
// Versionamento (TAREFA 3): nunca sobrescreve - nova versao e um NOVO
// registro, com documento_anterior_id apontando para a versao anterior
// (mesma ideia de encadeamento ja usada em PAD/usePlanoAssistencial.js,
// sem reinventar um padrao novo) e motivo_versao obrigatorio ao criar uma
// versao nova a partir de uma existente (validacao fica na camada de
// Service/Engine, nao no banco).
//
// Preparacao para assinatura eletronica (TAREFA 5 - NAO integra nada agora,
// so reserva os campos para nao precisar de outra migration quando a
// integracao for autorizada): assinatura_status, assinatura_provedor,
// assinatura_referencia_externa.
//
// Nota de auditoria: doc_historico (trilha de documentos_gerados) tem
// documento_id como relation fixa para pbc_doc_gerados - nao serve para
// documentos_arquivos sem alterar o alvo da relacao (fora do escopo
// autorizado nesta rodada). Por ora, a trilha de documentos_arquivos e
// coberta pelo encadeamento de versoes (documento_anterior_id) e pelos
// campos updated/criado_por. Registrado como melhoria futura, nao como
// pendencia bloqueante.

migrate((app) => {
  const pacientes  = app.findCollectionByNameOrId("pacientes");
  const cuidadoras = app.findCollectionByNameOrId("cuidadoras");
  const contratos  = app.findCollectionByNameOrId("pbc_contratos");
  const users      = app.findCollectionByNameOrId("users");

  // Mesma matriz DOC_READ/DOC_WRITE/DOC_DEL de templates/documentos_gerados
  // (migration 039) e doc_historico/template_versoes (migration 059) - dados
  // documentais sensiveis (RG/CPF/exames), ja nasce com RBAC correto em vez
  // de nascer aberto e precisar de uma correcao depois.
  const AUTH = "@request.auth.id != ''";
  const DOC_READ  = AUTH + " && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh' || @request.auth.role = 'financeiro')";
  const DOC_WRITE = AUTH + " && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh')";
  const DOC_DEL   = AUTH + " && @request.auth.role = 'admin'";

  // ==========================================================================
  // 1. documentos_arquivos - documentos por UPLOAD (nao gerados por template)
  // ==========================================================================
  const colArquivos = new Collection({
    "createRule": DOC_WRITE,
    "deleteRule": DOC_DEL,
    "listRule":   DOC_READ,
    "viewRule":   DOC_READ,
    "updateRule": DOC_WRITE,
    "name": "documentos_arquivos",
    "type": "base",
    "system": false,
    "id": "pbc_doc_arquivos",
    "indexes": [
      "CREATE INDEX `idx_docarq_tipo`       ON `documentos_arquivos` (`tipo_documento`)",
      "CREATE INDEX `idx_docarq_status`     ON `documentos_arquivos` (`status`)",
      "CREATE INDEX `idx_docarq_paciente`   ON `documentos_arquivos` (`paciente_id`)",
      "CREATE INDEX `idx_docarq_profissional` ON `documentos_arquivos` (`profissional_id`)",
      "CREATE INDEX `idx_docarq_contrato`   ON `documentos_arquivos` (`contrato_id`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_da_id",
        "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$",
        "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text"
      },
      {
        "hidden": false, "id": "select_da_tipo", "name": "tipo_documento", "type": "select",
        "required": true, "presentable": true, "system": false, "maxSelect": 1,
        "values": [
          "rg", "cpf", "cnh", "comprovante_residencia", "cartao_sus",
          "procuracao", "aditivo_contratual", "documento_medico", "prescricao",
          "exame", "certificado", "documento_profissional", "documento_interno", "outro"
        ]
      },
      {
        "hidden": false, "id": "text_da_titulo", "name": "titulo", "type": "text",
        "required": true, "presentable": true, "system": false,
        "autogeneratePattern": "", "max": 200, "min": 1, "pattern": ""
      },
      {
        "hidden": false, "id": "file_da_arquivo", "name": "arquivo", "type": "file",
        "required": true, "presentable": false, "system": false,
        "maxSelect": 1, "maxSize": 10485760,
        "mimeTypes": [
          "application/pdf", "image/jpeg", "image/png", "image/webp",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ]
      },
      {
        "hidden": false, "id": "select_da_status", "name": "status", "type": "select",
        "required": true, "presentable": false, "system": false, "maxSelect": 1,
        "values": ["rascunho", "em_revisao", "aprovado", "assinado", "vigente", "arquivado", "cancelado"]
      },
      {
        "hidden": false, "id": "number_da_versao", "name": "versao", "type": "number",
        "required": true, "presentable": false, "system": false, "max": null, "min": 1, "onlyInt": true
      },
      {
        "hidden": false, "id": "text_da_motivo_versao", "name": "motivo_versao", "type": "text",
        "required": false, "presentable": false, "system": false,
        "autogeneratePattern": "", "max": 500, "min": 0, "pattern": ""
      },
      {
        "hidden": false, "id": "date_da_validade", "name": "data_validade", "type": "date",
        "required": false, "presentable": false, "system": false
      },
      {
        "hidden": false, "id": "rel_da_paciente", "name": "paciente_id", "type": "relation",
        "required": false, "presentable": false, "system": false, "cascadeDelete": false,
        "collectionId": pacientes.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
      },
      {
        "hidden": false, "id": "rel_da_profissional", "name": "profissional_id", "type": "relation",
        "required": false, "presentable": false, "system": false, "cascadeDelete": false,
        "collectionId": cuidadoras.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
      },
      {
        "hidden": false, "id": "rel_da_contrato", "name": "contrato_id", "type": "relation",
        "required": false, "presentable": false, "system": false, "cascadeDelete": false,
        "collectionId": contratos.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
      },
      {
        "hidden": false, "id": "text_da_obs", "name": "observacoes", "type": "text",
        "required": false, "presentable": false, "system": false,
        "autogeneratePattern": "", "max": 1000, "min": 0, "pattern": ""
      },
      {
        // Preparacao para assinatura eletronica - TAREFA 5 da Sprint 11.
        // Nenhuma integracao feita agora; so os campos reservados.
        "hidden": false, "id": "select_da_assinatura_status", "name": "assinatura_status", "type": "select",
        "required": false, "presentable": false, "system": false, "maxSelect": 1,
        "values": ["nao_aplicavel", "pendente", "assinado"]
      },
      {
        "hidden": false, "id": "text_da_assinatura_provedor", "name": "assinatura_provedor", "type": "text",
        "required": false, "presentable": false, "system": false,
        "autogeneratePattern": "", "max": 100, "min": 0, "pattern": ""
      },
      {
        "hidden": false, "id": "text_da_assinatura_ref", "name": "assinatura_referencia_externa", "type": "text",
        "required": false, "presentable": false, "system": false,
        "autogeneratePattern": "", "max": 200, "min": 0, "pattern": ""
      },
      {
        "hidden": false, "id": "rel_da_criado_por", "name": "criado_por", "type": "relation",
        "required": false, "presentable": false, "system": false, "cascadeDelete": false,
        "collectionId": users.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
      },
      {
        "hidden": false, "id": "autodate_da_created", "name": "created", "type": "autodate",
        "onCreate": true, "onUpdate": false, "presentable": false, "system": false
      },
      {
        "hidden": false, "id": "autodate_da_updated", "name": "updated", "type": "autodate",
        "onCreate": true, "onUpdate": true, "presentable": false, "system": false
      }
    ]
  });

  try {
    app.save(colArquivos);
  } catch (e) {
    if (!e.message.includes("Collection name must be unique")) throw e;
    console.log("[060] Collection documentos_arquivos ja existe, ignorando.");
  }

  // Auto-relacao (encadeamento de versao) so pode ser adicionada DEPOIS que a
  // collection ja existe salva - nao e possivel referenciar collectionId da
  // propria collection no mesmo "new Collection({...})" que a cria.
  try {
    const colArquivosSalva = app.findCollectionByNameOrId("documentos_arquivos");
    if (!colArquivosSalva.fields.getByName("documento_anterior_id")) {
      colArquivosSalva.fields.add(new Field({
        "hidden": false, "id": "rel_da_anterior", "name": "documento_anterior_id", "type": "relation",
        "required": false, "presentable": false, "system": false, "cascadeDelete": false,
        "collectionId": colArquivosSalva.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
      }));
      app.save(colArquivosSalva);
      console.log("[060] documentos_arquivos: campo documento_anterior_id adicionado.");
    }
  } catch (e) {
    console.error("[060] ERRO ao adicionar documento_anterior_id: " + e.message);
  }

  // ==========================================================================
  // 2. documento_vinculos - vinculo generico documento <-> entidade
  //    (para PAD, Empresa, Colaborador, Cliente, e modulos futuros)
  // ==========================================================================
  const colVinculos = new Collection({
    "createRule": DOC_WRITE,
    "deleteRule": DOC_DEL,
    "listRule":   DOC_READ,
    "viewRule":   DOC_READ,
    "updateRule": DOC_WRITE,
    "name": "documento_vinculos",
    "type": "base",
    "system": false,
    "id": "pbc_doc_vinculos",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_docvinc_unico` ON `documento_vinculos` (`documento_colecao`, `documento_id`, `entidade_colecao`, `entidade_id`)",
      "CREATE INDEX `idx_docvinc_documento` ON `documento_vinculos` (`documento_colecao`, `documento_id`)",
      "CREATE INDEX `idx_docvinc_entidade`  ON `documento_vinculos` (`entidade_colecao`, `entidade_id`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_dv_id",
        "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$",
        "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text"
      },
      {
        // Nao e "relation" nativa porque o alvo varia entre 2 collections
        // (documentos_gerados OU documentos_arquivos) - PocketBase nao tem
        // relacao polimorfica. Integridade referencial fica na camada de
        // Service (documentoVinculoService), nao no banco - decisao ja
        // aceita ao optar pelo modelo hibrido (DECISOES_PENDENTES.md item 23).
        "hidden": false, "id": "select_dv_doc_colecao", "name": "documento_colecao", "type": "select",
        "required": true, "presentable": false, "system": false, "maxSelect": 1,
        "values": ["documentos_gerados", "documentos_arquivos"]
      },
      {
        "hidden": false, "id": "text_dv_doc_id", "name": "documento_id", "type": "text",
        "required": true, "presentable": false, "system": false,
        "autogeneratePattern": "", "max": 15, "min": 15, "pattern": "^[a-z0-9]+$"
      },
      {
        // Lista fechada por ora (PAD/Empresa/Colaborador/Cliente); Service
        // valida contra esta lista antes de gravar. Adicionar um valor novo
        // aqui no futuro e edicao de select, nao migration de schema nova -
        // e exatamente o ganho que motivou este modelo hibrido.
        "hidden": false, "id": "select_dv_ent_colecao", "name": "entidade_colecao", "type": "select",
        "required": true, "presentable": true, "system": false, "maxSelect": 1,
        "values": ["planos_assistenciais", "empresa", "colaboradores", "clientes"]
      },
      {
        "hidden": false, "id": "text_dv_ent_id", "name": "entidade_id", "type": "text",
        "required": true, "presentable": false, "system": false,
        "autogeneratePattern": "", "max": 15, "min": 15, "pattern": "^[a-z0-9]+$"
      },
      {
        "hidden": false, "id": "autodate_dv_created", "name": "created", "type": "autodate",
        "onCreate": true, "onUpdate": false, "presentable": false, "system": false
      },
      {
        "hidden": false, "id": "autodate_dv_updated", "name": "updated", "type": "autodate",
        "onCreate": true, "onUpdate": true, "presentable": false, "system": false
      }
    ]
  });

  try {
    app.save(colVinculos);
  } catch (e) {
    if (!e.message.includes("Collection name must be unique")) throw e;
    console.log("[060] Collection documento_vinculos ja existe, ignorando.");
  }

  console.log("[060] DMS Fase 1 - collections criadas: documentos_arquivos (upload) + documento_vinculos (vinculo generico).");

}, (app) => {
  for (const name of ["documento_vinculos", "documentos_arquivos"]) {
    try {
      app.delete(app.findCollectionByNameOrId(name));
      console.log("[060] rollback: " + name + " removida.");
    } catch (e) {
      if (!e.message.includes("no rows in result set")) console.warn("[060] DOWN ERRO em '" + name + "': " + e.message);
    }
  }
});
