/**
 * competenciaGeracaoFinanceira
 * TASK-FIN-025 — montagem pura dos lançamentos financeiros (Recebimentos e
 * Pagamentos) a partir de um Snapshot já gerado.
 *
 * Responsabilidade EXCLUSIVA: transformar `snapshot.dados` (produzido por
 * `competenciaSnapshot`/`competenciaSnapshotService`, TASK-FIN-023) em
 * arrays de payloads prontos para persistência — nenhum cálculo, nenhuma
 * consulta, nenhuma seleção. Todo valor monetário aqui é uma cópia literal
 * do que já está congelado em `snapshot.dados.pacientes[].totalBruto` /
 * `snapshot.dados.profissionais[].total`.
 *
 * Pureza: sem IO, sem PocketBase, sem React, sem Workflow — mesmo contrato
 * de pureza de competenciaEngine/competenciaResolver/competenciaApuracao/
 * competenciaSnapshot. Quem persiste é `competenciaGeracaoFinanceiraService`.
 *
 * PROIBIDO (e nunca feito aqui): importar/chamar `competenciaResolver`,
 * `competenciaApuracao`, `faturamentoDiarioPaciente`, `resolverCustoPlantao`
 * ou `financeiroAdapter`. Toda informação financeira vem exclusivamente do
 * Snapshot recebido como parâmetro.
 */

/**
 * Converte `periodo_inicio` (YYYY-MM-DD) no formato legado MM/YYYY — o campo
 * `mes` de `recebimentos_clientes`/`pagamentos_cuidadoras` continua
 * `required:true` no schema (nunca migrado, fora do escopo desta tarefa).
 * Pura formatação de string a partir de um dado já congelado no Snapshot —
 * não é um cálculo financeiro nem uma nova regra de negócio.
 */
function _mesLegado(periodoInicio) {
  if (!periodoInicio) return null;
  const partes = String(periodoInicio).slice(0, 10).split('-');
  if (partes.length !== 3) return null;
  const [ano, mes] = partes;
  return mes && ano ? `${mes}/${ano}` : null;
}

/**
 * Monta um payload de Recebimento por paciente previsto no Snapshot — nunca
 * mais de um paciente por vez, nunca a mesma pessoa duas vezes (a lista já
 * vem deduplicada de `competenciaApuracao`, TASK-FIN-022). Retorna `[]`
 * quando o Snapshot não é de FATURAMENTO ou não tem pacientes.
 *
 * `contrato_id` é deixado `null` nesta versão: o Snapshot (TASK-FIN-023)
 * atualmente não carrega o contrato de cada paciente em `dados.pacientes[]`
 * — apenas `pacienteId/nome/quantidadeAtendimentos/totalBruto`. Resolver o
 * contrato aqui exigiria consultar `contratos` de novo (fora do que esta
 * tarefa autoriza: "Toda informação financeira deve vir do Snapshot") ou
 * alterar `competenciaSnapshot` (expressamente proibido nesta Sprint).
 * Registrado como limitação conhecida — ver documento da tarefa.
 *
 * @param {object} snapshot — registro completo de `competencia_snapshots`
 * @param {{ usuarioId?:string, origem?:string }} [auditoria] — quem/onde
 *   disparou a geração; gravado em cada registro (`gerado_por`/`origem_geracao`)
 *   para auditoria por lançamento, sem afetar nenhum valor financeiro.
 * @returns {object[]} payloads prontos para `recebimentos_clientes.criar()`
 */
export function montarRecebimentos(snapshot, auditoria = {}) {
  const dados = snapshot?.dados;
  if (!dados || !Array.isArray(dados.pacientes) || dados.pacientes.length === 0) {
    return [];
  }

  const mes = _mesLegado(snapshot.periodo_inicio);

  return dados.pacientes.map((p) => ({
    paciente_id: p.pacienteId,
    competencia_id: snapshot.competencia_id,
    snapshot_id: snapshot.id,
    snapshot_versao: snapshot.versao,
    // GL-002-R1 (GL002-FIN-003): contrato e vencimento agora vêm CONGELADOS no
    // Snapshot (`competenciaApuracao` os resolve a partir do contrato/config do
    // paciente). Cópia literal — este módulo continua puro (nenhuma consulta).
    contrato_id: p.contratoId || null,
    data_vencimento: p.dataVencimento || null,
    mes,
    valor_receber: p.totalBruto,
    total_recebido: 0,
    saldo_receber: p.totalBruto,
    total_plantoes: p.quantidadeAtendimentos,
    status: 'pendente',
    // GL-003 Onda 8: todo registro recém-criado nasce vigente. Uma versão
    // anterior só deixa de ser vigente quando explicitamente superseded
    // pelo service (competenciaGeracaoFinanceiraService), nunca por default
    // implícito de schema — ver migration 212.
    vigente: true,
    descricao: `Competência ${snapshot.periodo_inicio} a ${snapshot.periodo_fim} — Snapshot v${snapshot.versao}`,
    gerado_por: auditoria.usuarioId || null,
    origem_geracao: auditoria.origem || 'competenciaGeracaoFinanceiraService',
  }));
}

/**
 * Monta um payload de Pagamento por profissional previsto no Snapshot.
 * Retorna `[]` quando o Snapshot não é de PAGAMENTO ou não tem profissionais.
 *
 * HARDENING-2 (Sprint de Hardening, TAREFA 3 — achado CRÍTICO da Sprint de
 * Homologação, `DECISOES_PENDENTES.md` item 18): antes desta correção,
 * `total_adiantado` era sempre gravado como `0`, ignorando qualquer
 * Adiantamento já recebido pelo profissional no período — risco real de
 * pagamento em duplicidade (o profissional recebia o Adiantamento e depois o
 * valor cheio do Pagamento da Competência, sem dedução).
 *
 * Correção adotada (sem alterar schema — `adiantamentos` continua sem
 * `competencia_id`, ver item 18 para a solução definitiva pendente de
 * autorização): o valor total de Adiantamentos de cada profissional dentro do
 * período da Competência (`periodo_inicio`..`periodo_fim`, mesmo campo `data`
 * já usado em `financeiroService.adiantamentos.contarNoMes`) é resolvido
 * ANTES desta função (I/O fica no service, mantendo este módulo puro) e
 * injetado via `adiantadoPorProfissional`. `saldo_pagar` já nasce descontado.
 *
 * @param {object} snapshot — registro completo de `competencia_snapshots`
 * @param {{ usuarioId?:string, origem?:string }} [auditoria] — mesmo
 *   propósito de `montarRecebimentos` (auditoria por lançamento).
 * @param {Record<string, number>} [adiantadoPorProfissional] — mapa
 *   `profissionalId -> total adiantado no período`, resolvido via I/O pelo
 *   service chamador (`competenciaGeracaoFinanceiraService`). Ausente/vazio
 *   equivale a nenhum adiantamento (compatível com chamadas antigas).
 * @returns {object[]} payloads prontos para `pagamentos_cuidadoras.criar()`
 */
export function montarPagamentos(snapshot, auditoria = {}, adiantadoPorProfissional = {}) {
  const dados = snapshot?.dados;
  if (!dados || !Array.isArray(dados.profissionais) || dados.profissionais.length === 0) {
    return [];
  }

  const mes = _mesLegado(snapshot.periodo_inicio);

  return dados.profissionais.map((p) => {
    const adiantado = adiantadoPorProfissional[p.profissionalId] || 0;
    const saldo = Math.max(0, (p.total || 0) - adiantado);
    return {
      cuidadora_id: p.profissionalId,
      competencia_id: snapshot.competencia_id,
      snapshot_id: snapshot.id,
      snapshot_versao: snapshot.versao,
      mes,
      total_atendimentos: p.quantidadeTurnos,
      total_adiantado: adiantado,
      total_pago: 0,
      saldo_pagar: saldo,
      status: 'pendente',
      // GL-003 Onda 8 — ver nota equivalente em montarRecebimentos acima.
      vigente: true,
      gerado_por: auditoria.usuarioId || null,
      origem_geracao: auditoria.origem || 'competenciaGeracaoFinanceiraService',
    };
  });
}
