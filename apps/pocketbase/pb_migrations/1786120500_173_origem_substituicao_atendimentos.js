/// <reference path="../pb_data/types.d.ts" />
// BUGFIX-003 (07/08/2026) — Substituições Operacionais.
//
// Causa raiz (achado durante a execução real do BUGFIX-003, teste
// `__realintegration__/bugfix-003.real.test.js`): `persistirSubstituicao`
// (workflowExecutor.js) grava `origem:"substituicao"` no atendimento, mas o
// campo select `atendimentos.origem` (mig. 1781321033_008) só aceitava
// ["manual","escala","plano_assistencial","ia"] — a criação falhava com
// `validation_invalid_value` e o erro era engolido pelo catch do handler,
// devolvendo "Failed to create record." sem detalhe.
//
// Correção: aditiva. Apenas ACRESCENTA "substituicao" às opções válidas do
// select existente — não remove, não renomeia, não altera nenhum valor já
// gravado nos registros existentes, não afeta os outros 4 valores.
migrate((app) => {
  const c = app.findCollectionByNameOrId("atendimentos");
  const campo = c.fields.getByName("origem");
  if (!campo) {
    console.log("[173-origem-substituicao] atendimentos.origem não existe, ignorando.");
    return;
  }
  if (campo.values && campo.values.includes("substituicao")) {
    console.log("[173-origem-substituicao] 'substituicao' já está em atendimentos.origem, ignorando.");
    return;
  }
  campo.values = [...(campo.values || []), "substituicao"];
  app.save(c);
  console.log("[173-origem-substituicao] 'substituicao' adicionada às opções de atendimentos.origem.");
}, (app) => {
  const c = app.findCollectionByNameOrId("atendimentos");
  const campo = c.fields.getByName("origem");
  if (campo && campo.values) {
    campo.values = campo.values.filter(v => v !== "substituicao");
    app.save(c);
  }
});
