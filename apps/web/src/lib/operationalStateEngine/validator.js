/**
 * operationalStateEngine/validator.js
 *
 * API pública do Motor de Estado Operacional.
 *
 * PRINCÍPIOS:
 *  - Nunca lança exceções para regras de negócio.
 *  - Sempre retorna { permitido: boolean, codigo: string|null, motivo: string|null, avisos: [] }
 *  - Independente de interface — funciona de qualquer módulo.
 *  - Nenhuma regra hardcoded — toda decisão vem do catálogo carregado pelo Resolver.
 *
 * Fluxo de decisão:
 *   1. resolverEstadoPaciente(codigo) → carrega o registro do catálogo
 *   2. avaliarPermissao(registro, operacao) → interpreta os campos permite_*
 *   3. logOperacao(resultado) → rastreabilidade
 *   4. retorna { permitido, codigo, motivo, avisos }
 *
 * Sprint M3 — Motor de Estado Operacional
 */

import {
  resolverEstadoPaciente,
  resolverEstadoContrato,
  resolverEstadoPlano,
  resolverEstadoAtendimento,
} from './resolver';
import {
  avaliarPermissao,
  codigoOSEPorEstado,
} from './rules';
import {
  resultadoPermitido,
  resultadoBloqueado,
  criarAviso,
} from './errorCodes';
import { logOperacao, logAviso } from './logger';
// M4: DomainEvents — publicação após mutação de estado
// C25: `pacienteEstadoAlterado` saiu daqui junto com a aposentadoria de
// `alterarEstadoPaciente` — quem publica esse evento hoje é o
// `workflowExecutor`, na porta oficial do paciente.
import { eventBus, atendimentoFinalizado, escalaCancelada } from '@/lib/domainEvents';
// C25: `invalidarCacheOSE` era usado só pela porta aposentada. O cache do
// catálogo continua sendo invalidado por quem edita o catálogo, não por aqui.
// M5: BusinessRulesEngine — fallback de estado e estado crítico
import { bre } from '@/lib/businessRulesEngine';

// ── resolverEstado ────────────────────────────────────────────────────────────

/**
 * Retorna o registro de estado do catálogo para uma entidade.
 *
 * @param {object} entidade     — registro do banco (paciente, contrato, plano)
 * @param {'paciente'|'contrato'|'plano'} tipoEntidade
 * @returns {Promise<object>}
 */
export async function resolverEstado(entidade, tipoEntidade = 'paciente') {
  switch (tipoEntidade) {
    case 'paciente': return resolverEstadoPaciente(entidade?.estado_operacional || 'ativo');
    case 'contrato': return resolverEstadoContrato(entidade?.status || 'ativo');
    case 'plano':    return resolverEstadoPlano(entidade?.estado_plano || 'vigente');
    default:
      logAviso('OSE009', `Tipo de entidade '${tipoEntidade}' não reconhecido. Usando estado ativo.`, { tipoEntidade });
      return resolverEstadoPaciente('ativo');
  }
}

// ── validarOperacao ───────────────────────────────────────────────────────────

/**
 * Ponto de entrada genérico para qualquer consulta ao OSE.
 * Despacha para a função especializada correta.
 *
 * C26 (PD-03): `'documentos'` NÃO está mais nesta lista. Cai no `default`,
 * que responde exatamente a verdade de hoje — "operação sem regra definida,
 * liberada por padrão". Ver a nota no lugar onde `podeGerarDocumento` estava.
 *
 * @param {'gerar_escala'|'faturamento'|'pagamentos'|'novos_atendimentos'|'encerrar_contrato'} operacao
 * @param {object} entidade
 * @param {'paciente'|'contrato'|'plano'} tipoEntidade
 * @returns {Promise<{ permitido, codigo, motivo, avisos }>}
 */
export async function validarOperacao(operacao, entidade, tipoEntidade = 'paciente') {
  switch (operacao) {
    case 'gerar_escala':       return podeGerarEscala(entidade);
    case 'faturamento':        return podeFaturar(entidade, tipoEntidade);
    case 'pagamentos':         return podePagar(entidade);
    case 'encerrar_contrato':  return podeEncerrarContrato(entidade);
    case 'novos_atendimentos': return _podeNovoAtendimento(entidade, tipoEntidade);
    default:
      logAviso('OSE009', `Operação '${operacao}' não reconhecida pelo OSE — liberada por padrão.`, { operacao });
      return resultadoPermitido([criarAviso('OAW001', `Operação '${operacao}' sem regra definida — liberada por padrão.`)]);
  }
}

// ── podeGerarEscala ───────────────────────────────────────────────────────────

/**
 * Verifica se a geração de escala é permitida para um paciente.
 *
 * ATENÇÃO — este gate NÃO é obrigatório e não roda (medido no C26). O JSDoc
 * dizia "gate obrigatório em useGerarEscala.js (todas as 3 funções de
 * geração)"; na verdade `useGerarEscala.js` apenas IMPORTA esta função
 * (linha 17) e nunca a invoca — o refactor W1.1 moveu a geração para o
 * EscalaEngine e deixou o import órfão. A barreira viva de escala é a BR-012,
 * avaliada em `escalaEngine/validator.js` sobre `pacientes.status`.
 * Registrado como GAP-OSE-013; ligar ou remover esta função é decisão de
 * produto, fora do escopo do C26.
 *
 * @param {object} paciente — registro completo do banco (deve ter campo estado_operacional)
 * @returns {Promise<{ permitido, codigo, motivo, avisos }>}
 */
export async function podeGerarEscala(paciente) {
  // M5 — BR-049: fallback de estado via BRE (rastreabilidade da decisão de fallback)
  const brFallback = bre.avaliar('BR-049', { estado_operacional: paciente?.estado_operacional }, 'OSE');
  const codigoEstado = brFallback.estado_resolvido || paciente?.estado_operacional || 'ativo';
  const estado = await resolverEstadoPaciente(codigoEstado);
  const { permitido, motivo } = avaliarPermissao(estado, 'gerar_escala');

  logOperacao({
    operacao:  'podeGerarEscala',
    entidade:  paciente?.id ?? '?',
    estado:    estado?.codigo,
    resultado: permitido,
    motivo,
  });

  if (!permitido) {
    const codigoOSE = codigoOSEPorEstado(estado?.codigo, 'gerar_escala');
    return resultadoBloqueado(codigoOSE, motivo);
  }
  return resultadoPermitido();
}

// ── podeGerarDocumento — REMOVIDA (C26, PD-03) ────────────────────────────────
//
// Era o gate documental do produto: lia `paciente.estado_operacional`,
// resolvia o registro no catálogo `estados_paciente` e bloqueava com OSE011
// quando `permite_documentos === false` (só 'encerrado' e 'obito', no seed da
// migration 025).
//
// Por que foi removida, e não preservada como recusa (o tratamento que
// `alterarEstadoPaciente` recebeu no C25): aquela é uma ESCRITORA, e mantê-la
// recusando impede que alguém reintroduza um segundo modelo de estado sem
// perceber. Esta era uma LEITORA de um campo congelado. Mantê-la — recusando
// ou permitindo — deixaria no código uma barreira que não existe, e é
// exatamente essa aparência que PD-03 manda desfazer.
//
// A remoção não afrouxa autorização nenhuma, porque o gate nunca chegou a
// negar nada: `estado_operacional` nasce vazio desde a migration 025 (medido
// no C23 e reconfirmado no C26 contra o banco real — vazio nos 5 pacientes da
// massa oficial), então o fallback BR-049 resolvia 'ativo' e a permissão era
// sempre concedida.
//
// PD-03 proíbe reapontar para `pacientes.status`: isso criaria uma regra nova
// — bloquear a emissão de documento para paciente com alta ou óbito — herdada
// por acidente de um catálogo que nunca esteve ligado. Se essa restrição for
// desejada algum dia, tem de nascer como decisão de produto explícita.
//
// Os dois call sites de produção (`documentos-sdp/geracao-consumidor` e
// `documentos-premium/emissao`) saíram no mesmo commit. O código de erro
// OSE011 continua no catálogo de `errorCodes.js` — nenhum outro consumidor,
// mas removê-lo renumeraria um catálogo estável sem benefício.

// ── podeFaturar ───────────────────────────────────────────────────────────────

/**
 * Verifica se o faturamento é permitido.
 * Suporta checagem por paciente OU por contrato.
 *
 * @param {object} entidade
 * @param {'paciente'|'contrato'} tipoEntidade
 * @returns {Promise<{ permitido, codigo, motivo, avisos }>}
 */
export async function podeFaturar(entidade, tipoEntidade = 'paciente') {
  let estado, codigoOSE;

  if (tipoEntidade === 'contrato') {
    estado = await resolverEstadoContrato(entidade?.status || 'ativo');
    codigoOSE = 'OSE005';
  } else {
    estado = await resolverEstadoPaciente(entidade?.estado_operacional || 'ativo');
    codigoOSE = codigoOSEPorEstado(estado?.codigo, 'faturamento');
  }

  const { permitido, motivo } = avaliarPermissao(estado, 'faturamento');

  logOperacao({
    operacao:  `podeFaturar[${tipoEntidade}]`,
    entidade:  entidade?.id ?? '?',
    estado:    estado?.codigo,
    resultado: permitido,
    motivo,
  });

  if (!permitido) return resultadoBloqueado(codigoOSE, motivo);
  return resultadoPermitido();
}

// ── podePagar ─────────────────────────────────────────────────────────────────

/**
 * Verifica se o pagamento de cuidadoras é permitido no estado atual.
 *
 * @param {object} paciente
 * @returns {Promise<{ permitido, codigo, motivo, avisos }>}
 */
export async function podePagar(paciente) {
  const codigoEstado = paciente?.estado_operacional || 'ativo';
  const estado = await resolverEstadoPaciente(codigoEstado);
  const { permitido, motivo } = avaliarPermissao(estado, 'pagamentos');

  logOperacao({
    operacao:  'podePagar',
    entidade:  paciente?.id ?? '?',
    estado:    estado?.codigo,
    resultado: permitido,
    motivo,
  });

  if (!permitido) return resultadoBloqueado('OSE001', motivo);
  return resultadoPermitido();
}

// ── podeEncerrarContrato ──────────────────────────────────────────────────────

/**
 * Verifica se um contrato pode ser encerrado/alterado no estado atual.
 *
 * @param {object} contrato — registro do banco (deve ter campo status)
 * @returns {Promise<{ permitido, codigo, motivo, avisos }>}
 */
export async function podeEncerrarContrato(contrato) {
  const estado = await resolverEstadoContrato(contrato?.status || 'ativo');
  const { permitido, motivo } = avaliarPermissao(estado, 'alteracoes');

  logOperacao({
    operacao:  'podeEncerrarContrato',
    entidade:  contrato?.id ?? '?',
    estado:    estado?.codigo,
    resultado: permitido,
    motivo,
  });

  if (!permitido) return resultadoBloqueado('OSE006', motivo);
  return resultadoPermitido();
}

// ── alterarEstadoPaciente ─────────────────────────────────────────────────────

/**
 * Altera o estado operacional de um paciente.
 *
 * APOSENTADA no CICLO 25 — ver a nota no corpo da função. Sempre recusa.
 * O fluxo descrito abaixo é o que ela FAZIA, mantido como registro histórico:
 *   1. validava que o novo estado existia no catálogo;
 *   2. carregava o paciente para obter o estado anterior;
 *   3. atualizava `estado_operacional`;
 *   4. invalidava o cache do OSE;
 *   5. publicava PacienteEstadoAlterado.
 *
 * NUNCA lança exceções para regras de negócio — retorna resultadoBloqueado().
 *
 * @param {string} pacienteId    — ID do registro em `pacientes`
 * @param {string} novoEstado    — código de estado (ex: 'hospitalizado')
 * @param {string} [motivo]      — motivo da alteração (para auditoria)
 * @param {string} [operadorId]  — ID do usuário que realizou a alteração
 * @returns {Promise<{ permitido, codigo, motivo, avisos }>}
 */
export async function alterarEstadoPaciente(pacienteId, novoEstado, motivo, operadorId) {
  // ══════════════════════════════════════════════════════════════════════════
  // C25 — APOSENTADO. Esta porta não escreve mais.
  // ══════════════════════════════════════════════════════════════════════════
  //
  // Decisão de PO formalizada no CICLO 23, depois de a matriz do C23 medir o
  // seguinte sobre `pacientes.estado_operacional`:
  //
  //   • esta função era o ÚNICO escritor de runtime, e tinha ZERO chamadores
  //     em produção. O único escritor que de fato rodou foi o backfill único
  //     da migration 025; pacientes criados depois nascem com o campo vazio;
  //   • dos 6 gates que leem o campo, NENHUM tem invocação viva. O C25
  //     registrou aqui que 5 não tinham call site e que o sexto
  //     (`podeGerarDocumento`) era alcançável mas inerte. O C26 corrigiu os
  //     dois lados: `podeGerarDocumento` foi removida (PD-03), e
  //     `podeGerarEscala` — o único que parecia ligado — está apenas
  //     IMPORTADO em `hooks/useGerarEscala.js:17` e nunca é chamado (o símbolo
  //     aparece uma única vez num arquivo de 178 linhas; o refactor W1.1 moveu
  //     a geração para o EscalaEngine e deixou o import para trás). A barreira
  //     viva de escala é a BR-012, que lê `pacientes.status`;
  //   • o campo não aparece em nenhum `.jsx`: o operador nunca o vê nem o edita;
  //   • quem de fato registra o estado do paciente é `pacientes.status`, lido
  //     pelas duas barreiras VIVAS do produto — a BR-012 (geração de escala) e
  //     o hook `bloqueio-atendimento-status-invalido.pb.js`.
  //
  // Não havia dois modelos disputando: havia um modelo vivo (`status`) e um
  // modelo dormente que nunca acordou.
  //
  // A função é PRESERVADA em vez de apagada, e passa a RECUSAR. O motivo é
  // defensivo: apagá-la deixaria o caminho livre para alguém reintroduzir um
  // segundo modelo de estado sem perceber. Recusando, qualquer chamada futura
  // falha alto, com a decisão explicada — e o campo não volta a divergir de
  // `status` em silêncio.
  //
  // A porta oficial de mudança de estado do paciente é
  // `workflowEngine/workflowExecutor.js::_transicaoEstadoPaciente` (C24), que
  // escreve `status`, é idempotente, arbitra concorrência pelo índice único da
  // migration 262 e grava auditoria.
  //
  // O campo em si NÃO foi removido do schema: manter como legado custa nada e
  // remover exigiria migration destrutiva sem benefício proporcional.
  return resultadoBloqueado(
    'OSE001',
    'alterarEstadoPaciente foi aposentada no CICLO 25: `pacientes.estado_operacional` '
    + 'não recebe mais escritas. A fonte canônica do estado do paciente é '
    + '`pacientes.status`, e a porta oficial é o workflow de ciclo de vida '
    + '(ALTA/OBITO/SUSPENSAO/INTERNACAO/REATIVACAO_PACIENTE).',
  );
}

// ── alterarEstadoAtendimento ──────────────────────────────────────────────────

// `alterarEstadoAtendimento` MUDOU DE ENDERECO (R4.1, reestruturacao 2026-09).
//
// Era a unica funcao deste arquivo que tocava o banco (`atendimentos.getOne`
// + `atendimentos.update`). Persistencia nao e responsabilidade de Engine —
// a regra-mae R4.1 diz Engine = regra pura, Service = orquestracao/IO.
//
// Agora vive em `@/services/operationalStateService`, com a MESMA assinatura
// e o MESMO retorno. A decisao continua aqui: o service chama
// `resolverEstadoAtendimento` e `avaliarPermissao` deste motor.
//
// Nao reintroduzir persistencia neste arquivo: a trava em
// `lib/__tests__/decisoes-arquiteturais.test.js` agora reprova qualquer
// chamada de colecao ou import do cliente PocketBase aqui e em rules.js.
// (A trava casa por substring, entao este comentario evita de proposito
//  escrever os literais que ela procura — foi a primeira coisa que ela
//  pegou.)

// ── helper interno ────────────────────────────────────────────────────────────

async function _podeNovoAtendimento(entidade, tipoEntidade) {
  let estado;
  if (tipoEntidade === 'contrato') {
    estado = await resolverEstadoContrato(entidade?.status || 'ativo');
    const { permitido, motivo } = avaliarPermissao(estado, 'novos_atendimentos');
    logOperacao({ operacao: 'podeNovoAtendimento[contrato]', entidade: entidade?.id, estado: estado?.codigo, resultado: permitido, motivo });
    if (!permitido) return resultadoBloqueado('OSE005', motivo);
    return resultadoPermitido();
  }
  // Para paciente: novos_atendimentos = permite_gerar_escala como proxy
  return podeGerarEscala(entidade);
}
