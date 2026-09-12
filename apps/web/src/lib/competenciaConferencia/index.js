/**
 * competenciaConferencia
 * EPIC-FIN-004 — motor puro da tela de Conferência Financeira da Competência.
 *
 * Responsabilidade EXCLUSIVA: transformar dados JÁ BUSCADOS (Competência,
 * Snapshot, Recebimentos, Pagamentos) num resumo financeiro + lista de
 * inconsistências + alertas classificados por severidade — para uma
 * conferência OPERACIONAL antes da emissão financeira definitiva.
 *
 * NUNCA (e nunca feito aqui): consultar atendimentos, contratos, vínculos ou
 * `financeiroAdapter`; recalcular faturamento ou pagamento. Toda a análise é
 * derivada exclusivamente de:
 *   - `competencia` (status, tipo, período);
 *   - `snapshot` (o registro completo de `competencia_snapshots`, incluindo
 *     `dados.pacientes/profissionais/atendimentos/excluidos/indicadores` —
 *     já congelados por `competenciaSnapshot`, TASK-FIN-023);
 *   - `recebimentos`/`pagamentos` (já gerados por
 *     `competenciaGeracaoFinanceiraService`, TASK-FIN-025).
 *
 * Pureza: sem IO, sem PocketBase, sem React. Quem busca os dados é
 * `competenciaConferenciaService.js`.
 *
 * ─── Proveniência de cada tipo de inconsistência (documentado para auditoria) ──
 *
 * As inconsistências de "contrato"/"vínculo" NÃO são recalculadas aqui — são
 * extraídas do que já foi registrado e congelado por outros módulos:
 *
 *   - `snapshot.dados.excluidos[]` (produzido por `competenciaResolver`,
 *     TASK-FIN-021, e apenas copiado para dentro do Snapshot por
 *     `competenciaSnapshot`, TASK-FIN-023) — cada exclusão já carrega um
 *     `motivo` oficial (`contrato_inativo`, `fora_da_vigencia`,
 *     `configuracao_invalida`, `cancelado`, `competencia_fechada`).
 *   - `snapshot.dados.atendimentos[]` (produzido por `competenciaApuracao`,
 *     TASK-FIN-022) — cada valor individual já carrega `origem`. O vocabulário
 *     é DIFERENTE nos dois lados, e confundi-los foi a causa do GAP-CONF-001:
 *       • FATURAMENTO (`_extrairAtendimentosFaturamento`):
 *         `snapshot` | `recalculado` | `indisponivel` | `valor_indisponivel`
 *         (este último criado por GL-002-R1 para o turno coberto que recalcula
 *         para zero). Itens trazem `pacienteId`, nunca `profissionalId`.
 *       • PAGAMENTO (`_extrairAtendimentosPagamento`):
 *         `snapshot` | `recalculado` | `indisponivel`, com `profissionalId` e
 *         `turno`.
 *     Cada contexto é analisado pelos campos que ele realmente emite — ver
 *     checagem 5.
 *
 * LIMITAÇÃO CONHECIDA E DOCUMENTADA (não corrigida silenciosamente): o motivo
 * `contrato_inativo` do resolver NÃO distingue "paciente nunca teve
 * contrato" de "contrato existiu e foi encerrado" — ambos os casos do
 * enunciado ("paciente sem contrato" / "contrato encerrado") caem no mesmo
 * balde aqui, unificados em um único tipo `contrato_invalido`. Corrigir essa
 * distinção exigiria alterar `competenciaResolver` (expressamente fora de
 * escopo desta epic). Da mesma forma, "vínculo inválido" é detectado com
 * confiança PARCIAL: o sinal limpo (`configuracao_invalida` em Competência
 * tipo=pagamento) cobre "nenhuma cuidadora com vínculo elegível", mas
 * `competenciaApuracao` não preserva, hoje, um marcador específico para
 * "vínculo encontrado mas duplicado/vencido" quando a cuidadora em si existe
 * — nesse caso o valor cai de volta no cadastro-base da cuidadora sem deixar
 * rastro de que o vínculo formal falhou. Ambas as limitações são inerentes à
 * granularidade do que já está congelado, não uma omissão desta tarefa.
 */

import { TIPOS_COMPETENCIA, ESTADOS_COMPETENCIA } from '@/lib/competenciaEngine';

// ─── Vocabulário ────────────────────────────────────────────────────────────

export const TIPOS_INCONSISTENCIA = Object.freeze({
  SNAPSHOT_INEXISTENTE:     'snapshot_inexistente',
  SNAPSHOT_NAO_INTEGRO:     'snapshot_nao_integro',
  COMPETENCIA_SEM_FECHAMENTO: 'competencia_sem_fechamento',
  LANCAMENTOS_AUSENTES:     'lancamentos_ausentes',
  DUPLICIDADE:              'duplicidade',
  CONTRATO_INVALIDO:        'contrato_invalido',       // cobre "paciente sem contrato" + "contrato encerrado"
  PROFISSIONAL_SEM_VALOR:   'profissional_sem_valor',  // lado PAGAMENTO: turno sem custo apurável
  VALOR_INDISPONIVEL:       'valor_indisponivel',      // lado FATURAMENTO: atendimento sem receita apurável (GAP-CONF-001)
  CONTRATO_AUSENTE:         'contrato_ausente',        // GAP-CONF-002: paciente congelado sem contrato resolvido
  VENCIMENTO_AUSENTE:       'vencimento_ausente',      // GAP-CONF-002/GAP-VENCIMENTO-001: sem data de vencimento resolvível
  ATENDIMENTO_JA_FATURADO:  'atendimento_ja_faturado', // GAP-COMP-001: já congelado numa Competência fechada do mesmo tipo
  VINCULO_INVALIDO:         'vinculo_invalido',
  OUTRAS_EXCLUSOES:         'outras_exclusoes',         // informativo: cancelado / competencia_fechada (sibling) / config faturamento
});

export const SEVERIDADE = Object.freeze({
  CRITICO: 'critico',
  ALTO:    'alto',
  MEDIO:   'medio',
  BAIXO:   'baixo',
});

const RANK_SEVERIDADE = { [SEVERIDADE.CRITICO]: 0, [SEVERIDADE.ALTO]: 1, [SEVERIDADE.MEDIO]: 2, [SEVERIDADE.BAIXO]: 3 };

// Severidade fixa por tipo — taxonomia estável, não contextual.
const SEVERIDADE_POR_TIPO = Object.freeze({
  [TIPOS_INCONSISTENCIA.SNAPSHOT_INEXISTENTE]:       SEVERIDADE.CRITICO,
  [TIPOS_INCONSISTENCIA.SNAPSHOT_NAO_INTEGRO]:       SEVERIDADE.CRITICO,
  [TIPOS_INCONSISTENCIA.DUPLICIDADE]:                SEVERIDADE.CRITICO,
  [TIPOS_INCONSISTENCIA.LANCAMENTOS_AUSENTES]:       SEVERIDADE.ALTO,
  [TIPOS_INCONSISTENCIA.CONTRATO_INVALIDO]:          SEVERIDADE.ALTO,
  [TIPOS_INCONSISTENCIA.PROFISSIONAL_SEM_VALOR]:     SEVERIDADE.ALTO,
  // Os três abaixo impedem uma emissão financeira correta: receita sem valor,
  // Recebimento sem contrato, Recebimento sem vencimento (inviabiliza
  // inadimplência/aging). Mesma faixa de LANCAMENTOS_AUSENTES — não são falha
  // de integridade do Snapshot (CRÍTICO), são dado obrigatório faltando.
  [TIPOS_INCONSISTENCIA.VALOR_INDISPONIVEL]:         SEVERIDADE.ALTO,
  [TIPOS_INCONSISTENCIA.CONTRATO_AUSENTE]:           SEVERIDADE.ALTO,
  [TIPOS_INCONSISTENCIA.VENCIMENTO_AUSENTE]:         SEVERIDADE.ALTO,
  // GAP-COMP-001: o mesmo atendimento virar receita duas vezes é dinheiro
  // cobrado a mais de um cliente real. Não há severidade menor cabível.
  [TIPOS_INCONSISTENCIA.ATENDIMENTO_JA_FATURADO]:    SEVERIDADE.ALTO,
  [TIPOS_INCONSISTENCIA.COMPETENCIA_SEM_FECHAMENTO]: SEVERIDADE.MEDIO,
  [TIPOS_INCONSISTENCIA.VINCULO_INVALIDO]:           SEVERIDADE.MEDIO,
  [TIPOS_INCONSISTENCIA.OUTRAS_EXCLUSOES]:           SEVERIDADE.BAIXO,
});

export function classificarSeveridade(tipo) {
  return SEVERIDADE_POR_TIPO[tipo] || SEVERIDADE.BAIXO;
}

const _round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _groupBy = (arr, fn) => {
  const map = new Map();
  for (const item of arr) {
    const key = fn(item);
    const lista = map.get(key) || [];
    lista.push(item);
    map.set(key, lista);
  }
  return map;
};

// ─── Resumo Financeiro ──────────────────────────────────────────────────────

/**
 * Resumo Financeiro exigido pela tela: quantidade de pacientes, quantidade
 * de profissionais, receita, custo, margem. Tudo copiado/derivado por
 * aritmética trivial do que já está congelado no Snapshot — zero recálculo.
 *
 * Nota de interpretação (documentada, não escondida): como cada Competência
 * é de exatamente um `tipo` (faturamento OU pagamento, nunca ambos —
 * decisão de EPIC-FIN-001), `receita` só é não-nula para tipo=faturamento e
 * `custo` só é não-nulo para tipo=pagamento. `margem` = receita - custo é,
 * na prática, hoje sempre igual a um dos dois termos isolado — útil para
 * uniformidade da tela, mas não deve ser lida como "lucro desta Competência"
 * sem cruzar com a Competência correspondente do outro tipo para o mesmo
 * período/contrato.
 */
export function calcularResumo(snapshot) {
  const dados = snapshot?.dados || {};
  const indicadores = dados.indicadores || {};
  const receita = dados.faturamento?.totalBruto ?? 0;
  const custo   = dados.pagamento?.total ?? 0;

  return {
    quantidadePacientes:     indicadores.quantidadePacientes ?? 0,
    quantidadeProfissionais: indicadores.quantidadeProfissionais ?? 0,
    receita: _round2(receita),
    custo:   _round2(custo),
    margem:  _round2(receita - custo),
  };
}

// ─── Inconsistências ────────────────────────────────────────────────────────

/**
 * Detecta as inconsistências operacionais de uma Competência, a partir
 * exclusivamente do que já foi buscado (nunca uma nova consulta).
 *
 * @param {{competencia:object, snapshot:object|null, recebimentos:object[], pagamentos:object[], validacaoSnapshot?:{estrutural:{valido:boolean,problemas:string[]}, integridade:{integro:boolean,motivo:string|null}}}} contexto
 * @returns {{tipo:string, severidade:string, titulo:string, descricao:string, quantidade:number, exemplos:object[]}[]}
 */
export function detectarInconsistencias({ competencia, snapshot, recebimentos = [], pagamentos = [], validacaoSnapshot = null, atendimentosJaFaturados = null }) {
  const out = [];
  const add = (tipo, titulo, descricao, quantidade, exemplos = []) => {
    out.push({ tipo, severidade: classificarSeveridade(tipo), titulo, descricao, quantidade, exemplos: exemplos.slice(0, 5) });
  };

  if (!competencia) {
    return out;
  }

  // 1. Snapshot inexistente — sem ele, nada mais pode ser conferido.
  if (!snapshot) {
    add(
      TIPOS_INCONSISTENCIA.SNAPSHOT_INEXISTENTE,
      'Snapshot inexistente',
      'Esta Competência ainda não possui nenhum Snapshot gerado — não é possível conferir valores nem lançamentos.',
      1
    );
    return out; // demais checagens dependem do snapshot
  }

  // 1b. Snapshot não íntegro — reaproveita a MESMA validação já usada pelo
  // Fechamento (competenciaSnapshotService.validarSnapshot, TASK-FIN-023/024)
  // — nunca recalculada aqui, apenas repassada pelo service.
  if (validacaoSnapshot) {
    const { estrutural, integridade } = validacaoSnapshot;
    if (estrutural && !estrutural.valido) {
      add(
        TIPOS_INCONSISTENCIA.SNAPSHOT_NAO_INTEGRO,
        'Snapshot estruturalmente inválido',
        estrutural.problemas.join('; '),
        1
      );
    }
    if (integridade && !integridade.integro) {
      add(
        TIPOS_INCONSISTENCIA.SNAPSHOT_NAO_INTEGRO,
        'Snapshot com hash divergente',
        integridade.motivo,
        1
      );
    }
  }

  // 2. Competência sem fechamento.
  if (competencia.status !== ESTADOS_COMPETENCIA.FECHADA) {
    add(
      TIPOS_INCONSISTENCIA.COMPETENCIA_SEM_FECHAMENTO,
      'Competência ainda não fechada',
      `Status atual: "${competencia.status}". Lançamentos financeiros só são gerados após o fechamento oficial.`,
      1
    );
  }

  const dados = snapshot.dados || {};
  const excluidos = Array.isArray(dados.excluidos) ? dados.excluidos : [];
  const excluidosPorMotivo = _groupBy(excluidos, e => e.motivo);

  // 3. Contrato inválido (paciente sem contrato / contrato encerrado — mesmo motivo do resolver, ver JSDoc).
  const contratoInvalido = excluidosPorMotivo.get('contrato_inativo') || [];
  if (contratoInvalido.length) {
    add(
      TIPOS_INCONSISTENCIA.CONTRATO_INVALIDO,
      'Paciente sem contrato vigente / contrato encerrado',
      'Atendimentos excluídos da apuração por ausência de contrato vigente na data (inclui contratos encerrados) — o resolver não distingue os dois casos.',
      contratoInvalido.length,
      contratoInvalido.map(e => ({ atendimentoId: e.atendimentoId, detalhe: e.detalhe }))
    );
  }

  // 4. Vínculo inválido — sinal limpo apenas em Competência tipo=pagamento.
  if (competencia.tipo === TIPOS_COMPETENCIA.PAGAMENTO) {
    const vinculoInvalido = excluidosPorMotivo.get('configuracao_invalida') || [];
    if (vinculoInvalido.length) {
      add(
        TIPOS_INCONSISTENCIA.VINCULO_INVALIDO,
        'Vínculo profissional×paciente inválido ou ausente',
        'Atendimentos excluídos por não ter nenhuma cuidadora com vínculo elegível ou cadastro-base configurado na data (detecção parcial — ver limitação documentada no engine).',
        vinculoInvalido.length,
        vinculoInvalido.map(e => ({ atendimentoId: e.atendimentoId, detalhe: e.detalhe }))
      );
    }
  }

  // 5. Item congelado sem valor apurável — sinal da apuração (TASK-FIN-022),
  // não do resolver.
  //
  // GAP-CONF-001 (2026-09-08): esta checagem era única e testava
  // `origem === 'indisponivel' && a.profissionalId`. As duas condições só
  // existem juntas no lado PAGAMENTO — `profissionalId` é emitido por
  // `apurarProfissional` e nunca por `_extrairAtendimentosFaturamento`. Numa
  // Competência de FATURAMENTO ela era estruturalmente incapaz de disparar:
  // medido contra um Snapshot real com 16 itens defeituosos, capturava zero.
  // Pior, GL-002-R1 introduziu o marcador MAIS ESPECÍFICO `valor_indisponivel`
  // para a receita (turno coberto que recalcula para 0 = lacuna de
  // configuração, nunca zero legítimo) e a taxonomia não acompanhou.
  //
  // A correção separa os dois contextos em vez de forçar o snapshot de
  // faturamento a imitar o formato do de pagamento: cada lado é analisado
  // pelos campos que ele realmente emite.
  const atendimentosCongelados = Array.isArray(dados.atendimentos) ? dados.atendimentos : [];

  if (competencia.tipo === TIPOS_COMPETENCIA.PAGAMENTO) {
    const semValor = atendimentosCongelados.filter(a => a.origem === 'indisponivel' && a.profissionalId);
    if (semValor.length) {
      add(
        TIPOS_INCONSISTENCIA.PROFISSIONAL_SEM_VALOR,
        'Profissional sem valor apurado',
        'A apuração não conseguiu precificar o turno (cuidadora não encontrada no cadastro no momento da apuração).',
        semValor.length,
        semValor.map(a => ({ atendimentoId: a.atendimentoId, profissionalId: a.profissionalId, turno: a.turno }))
      );
    }
  } else if (competencia.tipo === TIPOS_COMPETENCIA.FATURAMENTO) {
    // `valor_indisponivel` = turno EFETIVAMENTE coberto que recalculou para 0
    // (GL-002-R1). `indisponivel` = configuração comercial do paciente sequer
    // resolvida. Os dois são receita que não pôde ser apurada e não podem ser
    // lidos como "faturou zero".
    const semValor = atendimentosCongelados.filter(
      a => a.origem === 'valor_indisponivel' || a.origem === 'indisponivel'
    );
    if (semValor.length) {
      add(
        TIPOS_INCONSISTENCIA.VALOR_INDISPONIVEL,
        'Atendimento sem valor de faturamento apurado',
        'A apuração não conseguiu precificar estes atendimentos e congelou R$ 0,00 — lacuna de configuração comercial do paciente (ex.: modalidade "por plantão" sem valor de plantão cadastrado). Corrija a configuração na ficha do paciente e gere uma nova versão do Snapshot antes de fechar.',
        semValor.length,
        semValor.map(a => ({ atendimentoId: a.atendimentoId, pacienteId: a.pacienteId, data: a.data, origem: a.origem }))
      );
    }

    // GAP-CONF-002 — dados obrigatórios para a EMISSÃO do Recebimento.
    // `competenciaGeracaoFinanceira.montarRecebimentos` copia literalmente
    // `contratoId`/`dataVencimento` do Snapshot; nulos aqui viram um
    // Recebimento sem vínculo contratual e sem vencimento — e o fechamento é
    // irreversível, então o alerta precisa existir ANTES.
    const pacientesCongelados = Array.isArray(dados.pacientes) ? dados.pacientes : [];

    const semContrato = pacientesCongelados.filter(p => !p.contratoId);
    if (semContrato.length) {
      add(
        TIPOS_INCONSISTENCIA.CONTRATO_AUSENTE,
        'Paciente congelado sem contrato resolvido',
        'O Snapshot não registrou o contrato destes pacientes. O Recebimento gerado no fechamento nasceria sem vínculo contratual, impedindo rastreabilidade e cobrança. Verifique o contrato vigente do paciente e gere uma nova versão do Snapshot.',
        semContrato.length,
        semContrato.map(p => ({ pacienteId: p.pacienteId, nome: p.nome }))
      );
    }

    // GAP-COMP-001 (CICLO 15) — o mesmo atendimento em duas Competências.
    //
    // A pergunta NÃO é "os períodos se sobrepõem?". Períodos sobrepostos com
    // atendimentos distintos são legítimos, e períodos adjacentes idem —
    // bloquear calendário criaria falso impedimento. A pergunta é
    // "este atendimento já virou receita?", e ela se responde comparando
    // `atendimentoId` congelado contra `atendimentoId` congelado.
    //
    // O resolver já tem uma proteção equivalente (`COMPETENCIA_FECHADA`), mas
    // ela decide "irmandade" pela convenção `origem = "ativacao_contrato:<id>"`
    // (GL-003 COMP-FECHA-001): uma Competência criada pela UI nasce
    // `origem: "manual"` e fica invisível àquela regra nos dois sentidos —
    // foi exatamente assim que a massa acumulou duas Competências apurando os
    // mesmos 16 atendimentos. Aqui não se infere contrato: compara-se fato
    // congelado com fato congelado.
    const jaFaturados = atendimentosCongelados
      .map(a => ({ item: a, anterior: atendimentosJaFaturados?.get?.(a.atendimentoId) }))
      .filter(x => x.anterior);
    if (jaFaturados.length) {
      const outras = [...new Set(jaFaturados.map(x => x.anterior.label))];
      add(
        TIPOS_INCONSISTENCIA.ATENDIMENTO_JA_FATURADO,
        'Atendimento já considerado em outra competência de faturamento',
        `Estes atendimentos já estão congelados no Snapshot de ${outras.length > 1 ? 'Competências' : 'uma Competência'} `
        + `já fechada (${outras.join(', ')}). Fechar esta Competência faturaria o mesmo serviço uma segunda vez. `
        + 'Ajuste o período desta Competência para não recobrir o que já foi faturado, ou cancele-a.',
        jaFaturados.length,
        jaFaturados.map(x => ({
          atendimentoId: x.item.atendimentoId, data: x.item.data,
          competenciaAnterior: x.anterior.competenciaId, label: x.anterior.label,
        }))
      );
    }

    const semVencimento = pacientesCongelados.filter(p => !p.dataVencimento);
    if (semVencimento.length) {
      add(
        TIPOS_INCONSISTENCIA.VENCIMENTO_AUSENTE,
        'Paciente congelado sem data de vencimento',
        'O Snapshot não registrou a data de vencimento destes pacientes — normalmente porque "Dia Vencimento" não está preenchido na Configuração Financeira do contrato. O Recebimento nasceria sem vencimento, inviabilizando controle de inadimplência e aging.',
        semVencimento.length,
        semVencimento.map(p => ({ pacienteId: p.pacienteId, nome: p.nome }))
      );
    }
  }

  // 6/7. Lançamentos ausentes / duplicidade — cruzamento com Recebimentos/Pagamentos desta versão.
  const versao = snapshot.versao;
  if (competencia.tipo === TIPOS_COMPETENCIA.FATURAMENTO) {
    const esperados = dados.pacientes || [];
    const lancamentosVersao = recebimentos.filter(r => r.snapshot_versao === versao);
    const porPaciente = _groupBy(lancamentosVersao, r => r.paciente_id);

    if (competencia.status === ESTADOS_COMPETENCIA.FECHADA) {
      const ausentes = esperados.filter(p => !porPaciente.has(p.pacienteId));
      if (ausentes.length) {
        add(
          TIPOS_INCONSISTENCIA.LANCAMENTOS_AUSENTES,
          'Recebimentos ausentes',
          'Pacientes presentes no Snapshot sem Recebimento correspondente gerado para esta versão.',
          ausentes.length,
          ausentes.map(p => ({ pacienteId: p.pacienteId, nome: p.nome }))
        );
      }
    }

    const duplicados = [...porPaciente.entries()].filter(([, lista]) => lista.length > 1);
    if (duplicados.length) {
      add(
        TIPOS_INCONSISTENCIA.DUPLICIDADE,
        'Recebimentos duplicados',
        'Mais de um Recebimento encontrado para o mesmo paciente na mesma versão do Snapshot — deveria ser garantido pelo índice único da collection.',
        duplicados.length,
        duplicados.map(([pacienteId, lista]) => ({ pacienteId, quantidade: lista.length }))
      );
    }
  } else if (competencia.tipo === TIPOS_COMPETENCIA.PAGAMENTO) {
    const esperados = dados.profissionais || [];
    const lancamentosVersao = pagamentos.filter(p => p.snapshot_versao === versao);
    const porProfissional = _groupBy(lancamentosVersao, p => p.cuidadora_id);

    if (competencia.status === ESTADOS_COMPETENCIA.FECHADA) {
      const ausentes = esperados.filter(p => !porProfissional.has(p.profissionalId));
      if (ausentes.length) {
        add(
          TIPOS_INCONSISTENCIA.LANCAMENTOS_AUSENTES,
          'Pagamentos ausentes',
          'Profissionais presentes no Snapshot sem Pagamento correspondente gerado para esta versão.',
          ausentes.length,
          ausentes.map(p => ({ profissionalId: p.profissionalId, nome: p.nome }))
        );
      }
    }

    const duplicados = [...porProfissional.entries()].filter(([, lista]) => lista.length > 1);
    if (duplicados.length) {
      add(
        TIPOS_INCONSISTENCIA.DUPLICIDADE,
        'Pagamentos duplicados',
        'Mais de um Pagamento encontrado para o mesmo profissional na mesma versão do Snapshot — deveria ser garantido pelo índice único da collection.',
        duplicados.length,
        duplicados.map(([cuidadoraId, lista]) => ({ cuidadoraId, quantidade: lista.length }))
      );
    }
  }

  // 8. Outras exclusões (informativo — não é um dos 8 tipos nomeados, mas
  // preserva transparência total do que o resolver excluiu, "nunca esconder
  // motivo", herdado de TASK-FIN-021).
  const outras = [
    ...(excluidosPorMotivo.get('cancelado') || []),
    ...(excluidosPorMotivo.get('competencia_fechada') || []),
    ...(competencia.tipo === TIPOS_COMPETENCIA.FATURAMENTO ? (excluidosPorMotivo.get('configuracao_invalida') || []) : []),
  ];
  if (outras.length) {
    add(
      TIPOS_INCONSISTENCIA.OUTRAS_EXCLUSOES,
      'Outras exclusões registradas',
      'Atendimentos excluídos por cancelamento, pertencimento a outra Competência já fechada, ou configuração de faturamento ausente — informativo.',
      outras.length,
      outras.map(e => ({ atendimentoId: e.atendimentoId, motivo: e.motivo, detalhe: e.detalhe }))
    );
  }

  return out;
}

// ─── Barreira de fechamento (GAP-FECHAMENTO-001) ────────────────────────────

/**
 * Tipos de inconsistência que IMPEDEM o fechamento de uma Competência.
 *
 * O critério não é a severidade: é se o problema torna a EMISSÃO FINANCEIRA
 * incorreta ou impossível. Bloquear todo alerta ALTO seria errado — um deles
 * descreve exclusões corretamente tratadas.
 *
 * BLOQUEIA:
 *   • VALOR_INDISPONIVEL   — receita que a apuração não conseguiu precificar;
 *                            geraria Recebimento R$ 0,00 silencioso.
 *   • CONTRATO_AUSENTE     — Recebimento nasceria sem vínculo contratual.
 *   • VENCIMENTO_AUSENTE   — Recebimento sem vencimento inviabiliza
 *                            inadimplência/aging.
 *   • PROFISSIONAL_SEM_VALOR — o mesmo, do lado do custo.
 *   • DUPLICIDADE          — já existem lançamentos duplicados; fechar por
 *                            cima agrava.
 *   • SNAPSHOT_INEXISTENTE / SNAPSHOT_NAO_INTEGRO — redundante com as
 *                            pré-condições do fechamento, listados para que
 *                            esta regra seja completa por si só.
 *
 * NÃO bloqueia, deliberadamente:
 *   • CONTRATO_INVALIDO    — descreve atendimentos EXCLUÍDOS da apuração por
 *                            falta de contrato vigente na data. A exclusão é
 *                            o tratamento correto; os itens que entraram
 *                            continuam emitíveis. É informação operacional,
 *                            não impedimento.
 *   • VINCULO_INVALIDO, COMPETENCIA_SEM_FECHAMENTO (este está presente em
 *     TODA competência ainda aberta, por definição) e OUTRAS_EXCLUSOES.
 */
export const TIPOS_BLOQUEANTES_FECHAMENTO = Object.freeze([
  TIPOS_INCONSISTENCIA.SNAPSHOT_INEXISTENTE,
  TIPOS_INCONSISTENCIA.SNAPSHOT_NAO_INTEGRO,
  TIPOS_INCONSISTENCIA.DUPLICIDADE,
  TIPOS_INCONSISTENCIA.VALOR_INDISPONIVEL,
  TIPOS_INCONSISTENCIA.CONTRATO_AUSENTE,
  TIPOS_INCONSISTENCIA.VENCIMENTO_AUSENTE,
  TIPOS_INCONSISTENCIA.PROFISSIONAL_SEM_VALOR,
  // GAP-COMP-001: faturar o mesmo atendimento duas vezes e o unico item desta
  // lista cujo dano sai da base e chega ao cliente.
  TIPOS_INCONSISTENCIA.ATENDIMENTO_JA_FATURADO,
]);

/**
 * Função pura, compartilhada por quem precisa decidir se uma Competência pode
 * avançar para o fechamento — hoje a tela de Conferência (que a exibe) e
 * `competenciaFechamentoService` (que a impõe). Uma regra, dois consumidores;
 * nenhuma taxonomia paralela.
 *
 * @param {{tipo:string, titulo:string, quantidade:number}[]} inconsistencias
 * @returns {{bloqueado:boolean, motivos:{tipo:string,titulo:string,quantidade:number}[], resumo:string|null}}
 */
export function avaliarBloqueioFechamento(inconsistencias = []) {
  const motivos = inconsistencias
    .filter(i => TIPOS_BLOQUEANTES_FECHAMENTO.includes(i.tipo))
    .map(i => ({ tipo: i.tipo, titulo: i.titulo, quantidade: i.quantidade }));

  return {
    bloqueado: motivos.length > 0,
    motivos,
    resumo: motivos.length
      ? motivos.map(m => `${m.titulo}${m.quantidade > 1 ? ` (${m.quantidade})` : ''}`).join('; ')
      : null,
  };
}

/**
 * Converte as inconsistências detectadas em "alertas" ordenados por
 * severidade (Crítico → Alto → Médio → Baixo) — a mesma informação, num
 * formato mais direto para exibição em destaque no topo da tela.
 */
export function gerarAlertas(inconsistencias = []) {
  return [...inconsistencias]
    .sort((a, b) => RANK_SEVERIDADE[a.severidade] - RANK_SEVERIDADE[b.severidade])
    .map(i => ({
      severidade: i.severidade,
      titulo: i.titulo,
      mensagem: `${i.descricao}${i.quantidade > 1 ? ` (${i.quantidade} ocorrências)` : ''}`,
      tipo: i.tipo,
    }));
}

/**
 * Ponto de entrada único — monta o resultado completo da Conferência.
 * Nunca recalcula, nunca busca dados novos — só orquestra as funções puras
 * acima sobre o que já chegou como parâmetro.
 */
export function analisarConferencia({ competencia, snapshot, recebimentos = [], pagamentos = [], validacaoSnapshot = null, atendimentosJaFaturados = null }) {
  const resumo = snapshot ? calcularResumo(snapshot) : {
    quantidadePacientes: 0, quantidadeProfissionais: 0, receita: 0, custo: 0, margem: 0,
  };
  const inconsistencias = detectarInconsistencias({ competencia, snapshot, recebimentos, pagamentos, validacaoSnapshot, atendimentosJaFaturados });
  const alertas = gerarAlertas(inconsistencias);
  // GAP-FECHAMENTO-001: o veredito de "pode fechar?" viaja junto com a
  // análise, para que tela e serviço leiam exatamente a mesma conclusão.
  const bloqueioFechamento = avaliarBloqueioFechamento(inconsistencias);

  return { competencia, snapshot, resumo, inconsistencias, alertas, bloqueioFechamento };
}
