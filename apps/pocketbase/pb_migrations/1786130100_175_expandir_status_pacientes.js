/// <reference path="../pb_data/types.d.ts" />
// ADR-LIFECYCLE-001 (07/08/2026) — achado colateral, fora do escopo original
// do mandato (que é sobre `atendimentos`), mas bloqueador direto da
// verificação real deste sprint — disclosed explicitamente no relatório
// final.
//
// Causa raiz: `pacientes.status` (migration 001, base) é um select com
// apenas 2 valores: ["ativo","inativo"]. Só que 4 dos 5 workflows de
// transição de estado do paciente escrevem valores fora dessa lista:
//   - atualizarEstadoPacienteAlta   → status:"alta"
//   - atualizarEstadoPacienteObito  → status:"obito"
//   - atualizarEstadoSuspensao      → status:"suspenso"
//   - atualizarEstadoInternacao     → status:"internado"
// (só atualizarEstadoReativacao, que escreve "ativo", sempre funcionou).
//
// Confirmado ao vivo durante os testes reais do ADR-LIFECYCLE-001: rodar
// ALTA_PACIENTE contra uma instância de teste real falha na primeira etapa
// de mutação de estado ("Failed to update record." — validation_invalid_value
// engolido em mensagem genérica, mesmo padrão de erro já visto em BUGFIX-003/
// migration 173) — o workflow inteiro aborta ANTES de sequer chegar na etapa
// de cancelamento de atendimentos, o que por sua vez impedia até a validação
// do fix da ETAPA 3 deste mandato. OBITO_PACIENTE/SUSPENSAO_PACIENTE/
// INTERNACAO_PACIENTE têm exatamente o mesmo problema.
//
// Correção: aditiva. Apenas ACRESCENTA os 4 valores faltantes ao select
// existente — não remove, não renomeia, não altera nenhum valor já gravado.
migrate((app) => {
  const c = app.findCollectionByNameOrId("pacientes");
  const campo = c.fields.getByName("status");
  if (!campo) {
    console.log("[175-expandir-status-pacientes] pacientes.status não existe, ignorando.");
    return;
  }
  const faltantes = ["alta", "obito", "suspenso", "internado"].filter(v => !(campo.values || []).includes(v));
  if (faltantes.length === 0) {
    console.log("[175-expandir-status-pacientes] valores já presentes, ignorando.");
    return;
  }
  campo.values = [...(campo.values || []), ...faltantes];
  app.save(c);
  console.log(`[175-expandir-status-pacientes] adicionados: ${faltantes.join(", ")}`);
}, (app) => {
  const c = app.findCollectionByNameOrId("pacientes");
  const campo = c.fields.getByName("status");
  if (campo && campo.values) {
    campo.values = campo.values.filter(v => !["alta", "obito", "suspenso", "internado"].includes(v));
    app.save(c);
  }
});
