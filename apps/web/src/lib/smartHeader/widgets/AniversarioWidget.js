/**
 * widgets/AniversarioWidget.js — Prioridade 4 (Mensagens institucionais).
 *
 * Módulo PURO. Feature nova, aprovada pelo usuário (2026-07-24): widget
 * ÚNICO combinado — pacientes + profissionais que fazem aniversário HOJE,
 * nunca dois widgets separados (decisão do usuário, ver plano apresentado).
 * Fonte de dados: `AniversarioProvider.buscarAniversariantesHoje()` — a
 * regra "é aniversário hoje?" já foi aplicada lá (via `ehAniversarioHoje()`,
 * dateUtils.js); este resolvedor só monta o texto de exibição, mesmo
 * espírito de AlertWidget.js/CoberturaWidget.js (nenhuma regra de negócio
 * nova aqui, só apresentação).
 *
 * @param {Array<{id, nome, tipo:'paciente'|'profissional'}>} aniversariantesHoje
 *        — saída de AniversarioProvider.buscarAniversariantesHoje()
 * @returns {{priorityGroup:4, texto:string, quantidade:number, aniversariantes:Array} | null}
 */
export function resolverAniversarioWidget(aniversariantesHoje) {
  const lista = Array.isArray(aniversariantesHoje) ? aniversariantesHoje : [];
  const n = lista.length;
  if (n <= 0) return null; // RB-005 — sem conteúdo, não participa da rotação

  let texto;
  if (n === 1) {
    texto = `Hoje é aniversário de ${lista[0].nome}.`;
  } else if (n === 2) {
    texto = `Hoje é aniversário de ${lista[0].nome} e ${lista[1].nome}.`;
  } else {
    texto = `Hoje é aniversário de ${lista[0].nome} e mais ${n - 1} pessoas.`;
  }

  return { priorityGroup: 4, texto, quantidade: n, aniversariantes: lista };
}
