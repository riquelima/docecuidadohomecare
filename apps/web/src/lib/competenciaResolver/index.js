/**
 * competenciaResolver
 * TASK-FIN-021 (EPIC-FIN Fase 2) — resolução de pertencimento de atendimentos
 * a uma Competência.
 *
 * Responsabilidade EXCLUSIVA: dado um atendimento e uma Competência, decidir
 * se aquele atendimento pertence a ela — e, quando não pertence, explicar o
 * motivo de forma determinística. Nunca calcula valores, nunca soma, nunca
 * gera snapshot, nunca fecha competência. Independente da apuração financeira
 * (ver EPIC-FIN-003 Fase 2/3 — apuração/cálculo — que consumirá a lista
 * retornada por este módulo, sem repetir esta lógica de seleção).
 *
 * Pureza: sem IO, sem PocketBase, sem cálculo financeiro. Todas as listas
 * (contratos, configs, vínculos, cuidadoras, competências existentes) chegam
 * já buscadas via `contexto` — quem busca é `competenciaResolverService.js`.
 *
 * Reaproveita (não duplica) regras já consolidadas:
 *   - `resolverVinculoAtivo` (financialEngine/calculator.js, TASK-PAG-002) —
 *     única fonte de elegibilidade de vínculo profissional×paciente por data.
 *   - `TIPOS_COMPETENCIA` (competenciaEngine, EPIC-FIN-003) — únicos tipos
 *     válidos de competência.
 *
 * Achado documentado (não corrigido aqui, fora de escopo): a resolução de
 * "contrato vigente"/"config_faturamento vigente" deste módulo é NOVA e mais
 * estrita que `comercialEngine.buscarContratoAtivo`/`buscarConfigAtivaPorContrato`
 * — aquelas funções checam apenas o campo `status`/`ativo`, sempre em relação
 * a "hoje", e nunca verificam `vigencia_inicio`/`vigencia_fim`. Este resolver
 * precisa avaliar a data HISTÓRICA de cada atendimento (não "hoje"), então
 * reaproveitar aquelas funções não seria correto — o mesmo tipo de decisão
 * já tomada em TASK-PAG-002 (resolverVinculoAtivo vs. acharVinculo antigo).
 * O comercialEngine não foi alterado (fora do escopo desta tarefa).
 */

import { resolverVinculoAtivo } from '@/lib/financialEngine';
import { TIPOS_COMPETENCIA } from '@/lib/competenciaEngine';

// ─── Vocabulário oficial de exclusão ──────────────────────────────────────────

export const MOTIVOS_EXCLUSAO = Object.freeze({
  FORA_DA_VIGENCIA:      'fora_da_vigencia',
  CONTRATO_INATIVO:      'contrato_inativo',
  CONFIGURACAO_INVALIDA: 'configuracao_invalida',
  CANCELADO:             'cancelado',
  COMPETENCIA_FECHADA:   'competencia_fechada',
  // CORREÇÃO 03 (BUG-E2E-007, achado complementar): a busca de atendimentos
  // candidatos (competenciaResolverService.buscarAtendimentosDaCompetencia)
  // é global por PERÍODO, não por contrato/paciente — cabe inteiramente a
  // este engine decidir pertencimento. Antes desta correção, nenhuma
  // checagem comparava o contrato do atendimento ao contrato da própria
  // Competência: um atendimento de QUALQUER outro paciente/contrato, com
  // contrato e configuração próprios válidos, seria aceito como elegível de
  // uma Competência que não é a sua — o mesmo bug de isolamento do
  // BUG-E2E-007, mas na direção oposta (inclusão indevida, não exclusão
  // indevida). Descoberto ao escrever os testes de isolamento multi-cliente
  // desta correção.
  CONTRATO_DIVERGENTE:   'contrato_divergente',
});

const DESCRICOES_MOTIVO = Object.freeze({
  [MOTIVOS_EXCLUSAO.FORA_DA_VIGENCIA]:
    'A data do atendimento está fora do período (data_inicio/data_fim) da competência.',
  [MOTIVOS_EXCLUSAO.CONTRATO_INATIVO]:
    'Não existe exatamente um contrato vigente para o paciente na data do atendimento.',
  [MOTIVOS_EXCLUSAO.CONFIGURACAO_INVALIDA]:
    'Não existe configuração vigente (faturamento ou pagamento) aplicável na data do atendimento.',
  [MOTIVOS_EXCLUSAO.CANCELADO]:
    'O atendimento está marcado como cancelado.',
  [MOTIVOS_EXCLUSAO.COMPETENCIA_FECHADA]:
    'O atendimento já pertence ao período de outra competência do MESMO CONTRATO (mesmo tipo) já fechada.',
  [MOTIVOS_EXCLUSAO.CONTRATO_DIVERGENTE]:
    'O atendimento pertence a um contrato diferente do contrato ao qual esta competência está vinculada.',
});

/** Explica (texto humano) um código de motivo de exclusão. */
export function explicarMotivoExclusao(codigo) {
  return DESCRICOES_MOTIVO[codigo] || `Motivo de exclusão desconhecido: "${codigo}".`;
}

// ─── Helpers puros de data ────────────────────────────────────────────────────

const _d = (v) => (v ? String(v).slice(0, 10) : null);

function _noPeriodo(dataAtendimento, dataInicio, dataFim) {
  const data = _d(dataAtendimento);
  if (!data) return false;
  if (dataInicio && data < _d(dataInicio)) return false;
  if (dataFim && data > _d(dataFim)) return false;
  return true;
}

/**
 * ADR-LIFECYCLE-001: religado ao campo real `atendimentos.estado`
 * (migration 174, vocabulário único do OperationalStateEngine). Esta
 * checagem já existia antes da migration existir (ver comentário histórico
 * removido — cobria `atendimento.cancelado`/`atendimento.status`, nenhum
 * dos dois jamais existiu no schema, então a exclusão nunca disparava). A
 * lógica de exclusão em si NÃO mudou — só o nome do campo lido, agora real.
 */
function _atendimentoCancelado(atendimento) {
  return atendimento?.estado === 'cancelado';
}

/**
 * Resolve o contrato vigente de um paciente numa data — elegibilidade:
 * status === 'vigente' E vigencia_inicio já alcançada E vigencia_fim
 * inexistente ou ainda não alcançada. Se houver 0 ou 2+ elegíveis
 * simultâneos, não escolhe (mesma filosofia de resolverVinculoAtivo):
 * retorna `contrato: null` e sinaliza a ambiguidade em `ambiguo`.
 *
 * CERT-FIN-001 (achado crítico, corrigido): este filtro comparava
 * `c.status !== 'ativo'`, um valor eliminado do vocabulário de
 * `contratos.status` pela migration 056 (`contrato_ciclo_vida_completo`),
 * que renomeou "ativo" para "vigente" e migrou todos os registros
 * existentes. Como este módulo (`competenciaResolver`, TASK-FIN-021) nunca
 * teve teste unitário próprio, a regressão nunca foi detectada — nenhum
 * atendimento era considerado elegível para NENHUMA Competência (FATURAMENTO
 * ou PAGAMENTO, ambos dependem deste mesmo pré-requisito), sempre excluído
 * com o motivo `contrato_inativo`, mesmo quando o contrato do paciente
 * estava genuinamente vigente. `comercialEngine/leitura.js` já usa
 * `status = "vigente"` corretamente — esta era a única rota que ainda
 * checava o valor legado.
 */
function _resolverContratoVigente(contratosDoPaciente, dataRef) {
  const ref = _d(dataRef);
  const elegiveis = (contratosDoPaciente || []).filter(c => {
    if (c.status !== 'vigente') return false;
    const ini = _d(c.vigencia_inicio);
    if (ini && ini > ref) return false;
    const fim = _d(c.vigencia_fim);
    if (fim && fim < ref) return false;
    return true;
  });
  if (elegiveis.length === 1) return { contrato: elegiveis[0], ambiguo: false };
  return { contrato: null, ambiguo: elegiveis.length > 1 };
}

/** Mesma filosofia de `_resolverContratoVigente`, para config_faturamento de um contrato. */
function _resolverConfigFaturamentoVigente(configsDoContrato, dataRef) {
  const ref = _d(dataRef);
  const elegiveis = (configsDoContrato || []).filter(cf => {
    if (cf.ativo !== true) return false;
    const ini = _d(cf.vigencia_inicio);
    if (ini && ini > ref) return false;
    const fim = _d(cf.vigencia_fim);
    if (fim && fim < ref) return false;
    return true;
  });
  if (elegiveis.length === 1) return { config: elegiveis[0], ambiguo: false };
  return { config: null, ambiguo: elegiveis.length > 1 };
}

/**
 * Existência de configuração de custo para PAGAMENTO — apenas verifica SE há
 * de onde viria um valor (vínculo ou cadastro-base), nunca calcula o valor
 * em si. Não usa `custoDoVinculo`/`calcCustoCuidadora`/`resolverCustoPlantao*`
 * (funções de CÁLCULO, fora de escopo aqui) — só olha para a presença de
 * campos monetários.
 */
function _temConfiguracaoPagamento(vinculo, cuidadora) {
  if (vinculo && (vinculo.valor_diurno != null || vinculo.valor_noturno != null || vinculo.valor_plantao != null)) {
    return true;
  }
  const base = cuidadora?.valor_plantao ?? cuidadora?.valor_diario;
  return base != null && Number(base) > 0;
}

function _excluido(motivo, detalhe) {
  return { pertence: false, motivo, detalhe: detalhe || explicarMotivoExclusao(motivo) };
}

// ─── API pública ──────────────────────────────────────────────────────────────

/**
 * Decide se UM atendimento pertence a uma Competência. Ordem de verificação
 * (mais barata/determinística primeiro): cancelamento → período →
 * competência-irmã já fechada → contrato vigente do paciente → CORREÇÃO 03:
 * contrato do atendimento == contrato da própria Competência (quando
 * escopada) → configuração vigente (por tipo). A primeira falha decide o
 * motivo — não são acumulados.
 *
 * @param {object} atendimento
 * @param {object} competencia — { id, tipo, data_inicio, data_fim, status }
 * @param {{
 *   contratosPorPaciente?: Map<string, object[]>,
 *   configsFaturamentoPorContrato?: Map<string, object[]>,
 *   vinculos?: object[],
 *   cuidadorasPorId?: Map<string, object>,
 *   competenciasExistentes?: object[],
 * }} [contexto] — todas as listas já buscadas (sem IO aqui).
 * @returns {{pertence:true} | {pertence:false, motivo:string, detalhe:string}}
 */
export function validarPertencimento(atendimento, competencia, contexto = {}) {
  const {
    contratosPorPaciente = new Map(),
    configsFaturamentoPorContrato = new Map(),
    vinculos = [],
    cuidadorasPorId = new Map(),
    competenciasExistentes = [],
  } = contexto;

  if (!atendimento || !competencia) {
    return _excluido(MOTIVOS_EXCLUSAO.CONFIGURACAO_INVALIDA, 'Atendimento ou competência ausente.');
  }

  const dataAt = atendimento.data;

  // 1. Cancelamento
  if (_atendimentoCancelado(atendimento)) {
    return _excluido(MOTIVOS_EXCLUSAO.CANCELADO);
  }

  // 2. Período da competência
  if (!_noPeriodo(dataAt, competencia.data_inicio, competencia.data_fim)) {
    return _excluido(MOTIVOS_EXCLUSAO.FORA_DA_VIGENCIA);
  }

  // 3. Já pertence a outra competência do MESMO CONTRATO/ESCOPO (mesmo tipo),
  //    definitivamente fechada.
  //
  //    CORREÇÃO 03 (BUG-E2E-007, P0 CRÍTICO SISTÊMICO): esta checagem
  //    originalmente comparava apenas `tipo`+`status`+sobreposição de
  //    `data_inicio`/`data_fim` — SEM nenhum vínculo de contrato/paciente.
  //    Como `criarCompetenciaInicialWF` (workflowExecutor.js) cria UMA
  //    Competência de `faturamento` POR CONTRATO na ativação, com
  //    `data_inicio`/`data_fim` sempre iguais ao mês corrente inteiro,
  //    TODAS as Competências de clientes diferentes ativados no mesmo mês
  //    compartilham o mesmo período. A checagem antiga tratava qualquer
  //    Competência fechada de QUALQUER outro contrato, no mesmo mês, como
  //    "irmã" — excluindo permanentemente os atendimentos de um cliente só
  //    porque outro cliente, sem nenhuma relação, já havia fechado sua
  //    própria Competência naquele mês. Reproduzido e confirmado no E2E
  //    (Cliente 20: 10 dos seus 22 atendimentos excluídos por 5
  //    Competências fechadas de OUTROS contratos).
  //
  //    Regra de Ouro da correção: uma Competência-irmã só pode excluir um
  //    atendimento se pertencer ao MESMO contrato — nunca por período
  //    global isolado. Reaproveita (não inventa) a única relação já
  //    existente e já garantida única no banco: a convenção
  //    `origem = "ativacao_contrato:<contratoId>"`, escrita por
  //    `criarCompetenciaInicialWF` e reforçada pelo índice único parcial
  //    `idx_comp_origem_ativacao_unique` (migration 181,
  //    `origem LIKE 'ativacao_contrato:%'`) — já usada em produção como
  //    chave de busca por contrato (ver `fin001-bug012.real.test.js`).
  //    Nenhum campo novo, nenhuma migration: a relação já existe.
  //
  //    Competências SEM essa convenção (`origem` nula, `'manual'`, ou
  //    qualquer outro valor — ex.: criadas via `ConfigFinanceiraPage`, que
  //    não são escopadas a um contrato específico) preservam o
  //    comportamento histórico de exclusão por período+tipo+status: essas
  //    nunca tiveram um contrato como escopo, então o período continua
  //    sendo o único sinal disponível — não há regressão para esse caso,
  //    que é o único para o qual a checagem antiga foi originalmente
  //    correta.
  const ORIGEM_CONTRATO_PREFIXO = 'ativacao_contrato:';
  const _origemContrato = (c) =>
    (typeof c?.origem === 'string' && c.origem.startsWith(ORIGEM_CONTRATO_PREFIXO))
      ? c.origem
      : null;
  const origemContratoAtual = _origemContrato(competencia);

  const pertenceAOutraFechada = (competenciasExistentes || []).some(c => {
    if (c.id === competencia.id) return false;
    if (c.tipo !== competencia.tipo) return false;
    if (c.status !== 'fechada') return false;
    if (!_noPeriodo(dataAt, c.data_inicio, c.data_fim)) return false;

    const origemContratoCandidata = _origemContrato(c);

    // GL-003 COMP-FECHA-001 (Certificação Integral, 21/08/2026) — CORREÇÃO 04:
    // a versão anterior deste `if` tratava "pelo menos uma das duas não é
    // escopada" como "mantém o comportamento histórico (período+tipo+
    // status)" — ou seja, `return true` sempre que qualquer um dos dois
    // lados não tivesse a convenção `origem = "ativacao_contrato:<id>"`,
    // MESMO quando o outro lado tinha. Isso reabre exatamente o BUG-E2E-007
    // que a CORREÇÃO 03 (acima) já havia fechado: uma Competência antiga
    // sem escopo de contrato (`origem: "gl002"`, `"r1fin"`, ou qualquer
    // valor fora da convenção — dado real de massa de teste anterior,
    // reproduzido em GL-003 §16.5) voltava a ser tratada como "irmã" de
    // QUALQUER Competência nova escopada a um contrato específico, no mesmo
    // período+tipo — zerando silenciosamente a apuração de um contrato
    // totalmente sem relação (reproduzido ao vivo: `CT-21082026-001`,
    // R$15.500,00/mês, 11/11 atendimentos de agosto excluídos por
    // `competencia_fechada` citando uma Competência "GL002 08/2026 FAT" que
    // nunca teve nenhuma relação com aquele contrato).
    //
    // Regra de Ouro (reafirmada): "Competência sem escopo de contrato não
    // pode ser tratada automaticamente como pertencente ao contrato atual."
    // Uma Competência só pode ser "irmã" de outra por período+tipo+status
    // (sem confirmação de contrato) quando NENHUMA das duas tem escopo de
    // contrato — esse é o único caso em que nunca houve informação de
    // contrato disponível para nenhum dos dois lados (ex.: Competências de
    // PAGAMENTO, que são period-wide por desenho — Teste 10 do arquivo de
    // isolamento multicliente). Quando EXATAMENTE um dos dois lados tem
    // escopo de contrato e o outro não, não há evidência de que cubram o
    // mesmo contrato — a resposta correta é "não são irmãs" (não excluir),
    // nunca "assumir que são" só por compartilhar o período.
    if (origemContratoAtual && origemContratoCandidata) {
      // Ambas escopadas a um contrato: só é "irmã" se for o MESMO contrato.
      return origemContratoCandidata === origemContratoAtual;
    }
    if (!origemContratoAtual && !origemContratoCandidata) {
      // Nenhuma das duas é escopada a um contrato: nunca houve informação
      // de contrato para nenhum dos lados — período+tipo+status continua
      // sendo o único sinal disponível (comportamento histórico legítimo,
      // ex.: Pagamento period-wide).
      return true;
    }
    // Exatamente uma das duas é escopada a um contrato e a outra não:
    // não há evidência de que cubram o mesmo contrato — nunca tratar como
    // irmã só por coincidência de período.
    return false;
  });
  if (pertenceAOutraFechada) {
    return _excluido(MOTIVOS_EXCLUSAO.COMPETENCIA_FECHADA);
  }

  // 4. Contrato vigente do paciente — pré-requisito comum a FATURAMENTO e PAGAMENTO
  //    (um atendimento só é elegível se o paciente atendido tinha engajamento
  //    contratual ativo naquela data).
  const contratosDoPaciente = contratosPorPaciente.get(atendimento.paciente_id) || [];
  const { contrato, ambiguo: contratoAmbiguo } = _resolverContratoVigente(contratosDoPaciente, dataAt);
  if (!contrato) {
    return _excluido(
      MOTIVOS_EXCLUSAO.CONTRATO_INATIVO,
      contratoAmbiguo
        ? 'Múltiplos contratos vigentes simultâneos para o paciente nesta data — inconsistência de dado.'
        : 'Nenhum contrato vigente para o paciente nesta data.',
    );
  }

  // 4b. CORREÇÃO 03 (BUG-E2E-007, achado complementar — "Regra de Ouro" da
  //     missão: Competência + CONTRATO + Paciente + Período): até aqui, o
  //     passo 4 só confirma que o PACIENTE do atendimento tem algum contrato
  //     vigente — nunca que esse contrato é o mesmo ao qual ESTA Competência
  //     está vinculada. Sem esta checagem, o atendimento de um cliente
  //     totalmente diferente (com seu próprio contrato/config válidos)
  //     também seria aceito como elegível desta Competência — a mesma causa
  //     raiz do BUG-E2E-007 (ausência de escopo por contrato/paciente),
  //     agora na direção de INCLUSÃO indevida em vez de exclusão indevida.
  //     Só se aplica quando a própria Competência é escopada a um contrato
  //     (`origem = "ativacao_contrato:<id>"` — mesma convenção do passo 3);
  //     Competências sem esse escopo (manuais/period-wide) continuam
  //     aceitando qualquer paciente com contrato/config válidos, como
  //     sempre foi o desenho para esse caso.
  if (origemContratoAtual && `${ORIGEM_CONTRATO_PREFIXO}${contrato.id}` !== origemContratoAtual) {
    return _excluido(MOTIVOS_EXCLUSAO.CONTRATO_DIVERGENTE);
  }

  // 5. Configuração vigente — depende do tipo da competência
  if (competencia.tipo === TIPOS_COMPETENCIA.FATURAMENTO) {
    const configsDoContrato = configsFaturamentoPorContrato.get(contrato.id) || [];
    const { config, ambiguo: configAmbiguo } = _resolverConfigFaturamentoVigente(configsDoContrato, dataAt);
    if (!config) {
      return _excluido(
        MOTIVOS_EXCLUSAO.CONFIGURACAO_INVALIDA,
        configAmbiguo
          ? 'Múltiplas config_faturamento vigentes simultâneas para o contrato — inconsistência de dado.'
          : 'Nenhuma config_faturamento vigente para o contrato nesta data.',
      );
    }
  } else if (competencia.tipo === TIPOS_COMPETENCIA.PAGAMENTO) {
    const cuidadoraIds = [atendimento.cuidadora_diurno_id, atendimento.cuidadora_noturno_id].filter(Boolean);
    if (cuidadoraIds.length === 0) {
      return _excluido(MOTIVOS_EXCLUSAO.CONFIGURACAO_INVALIDA, 'Atendimento sem cuidadora vinculada.');
    }
    const algumConfigurado = cuidadoraIds.some(cuidadoraId => {
      const vincResult = resolverVinculoAtivo(vinculos, cuidadoraId, atendimento.paciente_id, dataAt);
      const vinculo = vincResult.sucesso ? vincResult.valor : null;
      const cuidadora = cuidadorasPorId.get(cuidadoraId);
      return _temConfiguracaoPagamento(vinculo, cuidadora);
    });
    if (!algumConfigurado) {
      return _excluido(
        MOTIVOS_EXCLUSAO.CONFIGURACAO_INVALIDA,
        'Nenhuma cuidadora deste atendimento tem vínculo elegível ou cadastro-base configurado nesta data.',
      );
    }
  } else {
    return _excluido(MOTIVOS_EXCLUSAO.CONFIGURACAO_INVALIDA, `Tipo de competência desconhecido: "${competencia.tipo}".`);
  }

  return { pertence: true };
}

/**
 * Resolve, para uma lista de atendimentos já buscada (tipicamente todos os
 * atendimentos no período da competência), quais pertencem e quais não —
 * reutilizando `validarPertencimento` por item (única implementação da
 * decisão, nunca duplicada entre o caso unitário e o caso em lote).
 *
 * @returns {{ elegiveis: object[], excluidos: {atendimentoId:string, motivo:string, detalhe:string}[] }}
 */
export function resolverAtendimentosElegiveis(competencia, atendimentos = [], contexto = {}) {
  const elegiveis = [];
  const excluidos = [];

  for (const atendimento of atendimentos) {
    const resultado = validarPertencimento(atendimento, competencia, contexto);
    if (resultado.pertence) {
      elegiveis.push(atendimento);
    } else {
      excluidos.push({ atendimentoId: atendimento.id, motivo: resultado.motivo, detalhe: resultado.detalhe });
    }
  }

  return { elegiveis, excluidos };
}
