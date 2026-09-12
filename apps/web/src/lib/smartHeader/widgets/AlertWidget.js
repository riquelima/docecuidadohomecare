/**
 * widgets/AlertWidget.js — Prioridade 1 (Alertas críticos).
 *
 * Módulo PURO. Fonte de dados (Decisão Arquitetural Smart Header Fase 2):
 * `AlertEngine.filtrarCriticos(AlertEngine.consolidarAlertas(porFonte))` —
 * ver lib/alertEngine/AlertEngine.js. NÃO lê `pendencias_operacionais` nem
 * a coleção `alertas` diretamente — o AlertEngine consolida o que os
 * motores de origem (coverageEngine, escalaEngine, financialEngine,
 * documentEngine, e futuramente contrato/PAD) já classificaram como crítico.
 *
 * @param {Array} alertasCriticos — saída de AlertEngine.filtrarCriticos()
 * @returns {{priorityGroup:1, texto:string, quantidade:number, alertas:Array} | null}
 */
export function resolverAlertWidget(alertasCriticos) {
  const lista = Array.isArray(alertasCriticos) ? alertasCriticos : [];
  const n = lista.length;
  if (n <= 0) return null; // RB-005 — sem conteúdo, não participa da rotação

  const primeiro = lista[0];
  const texto = n === 1
    ? (primeiro?.titulo ? primeiro.titulo : 'Existe 1 alerta crítico que exige atenção imediata.')
    : `${n} alertas críticos exigem atenção${primeiro?.titulo ? ` — mais urgente: ${primeiro.titulo}` : ''}.`;

  return { priorityGroup: 1, texto, quantidade: n, alertas: lista };
}
