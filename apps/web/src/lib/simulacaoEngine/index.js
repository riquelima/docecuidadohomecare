/**
 * simulacaoEngine/index.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * Engine PURO — zero IO, zero PocketBase, zero React. Mesmo contrato de
 * pureza de clienteEngine/leadEngine/pricingEngine.
 *
 * Responsabilidade: validações de criação, atualização, aprovação e
 * transição de status de cenários de simulação comercial. Cada cenário
 * vive em `estudos_comerciais_simulacoes` (collection própria, 1:N com EC).
 *
 * NUNCA calcula pricing — delegação ao pricingEngine é feita pelo
 * simulacaoService (via estudoComercialEngine.calcularPrecificacaoEstudo).
 *
 * Referência de domínio: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Simulações"
 * e docs/auditoria-go-live/DECISOES_ARQUITETURAIS_CENARIOS.md (Decisão 1 +
 * Revisão 3): "Simulação" é a implementação FÍSICA; o conceito de negócio é
 * CENÁRIO COMERCIAL. Vocabulário oficial em código novo: STATUS_CENARIO /
 * contrato Scenario (abaixo). STATUS_SIMULACAO permanece APENAS como
 * compatibilidade histórica com os consumidores existentes.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 */

/**
 * @typedef {object} Scenario — CONTRATO OFICIAL da entidade Cenário Comercial
 * (Revisão 3, 2026-07-13). Não é classe — é a forma canônica que TODO código
 * novo (UI, Comparador, snapshot, documental, ISA) deve assumir ao receber
 * um cenário. Fisicamente = 1 registro de `estudos_comerciais_simulacoes`
 * (migs 041 + 106).
 *
 * @property {string}  id                       — id físico (PocketBase)
 * @property {string}  codigo                   — identidade FUNCIONAL permanente (CEN-01; cenários
 *                                                 anteriores a 2026-08-20 mantêm o formato antigo CEN-000001)
 * @property {string}  titulo
 * @property {string}  status                   — STATUS_CENARIO.* (máquina R2.1)
 * @property {number}  versao                   — linhagem R2.10 (menor unidade comercial versionável)
 * @property {string}  [data_versao]
 * @property {string}  [motivo_versao]
 * @property {string}  [cenario_origem_id]      — de quem foi duplicado/versionado
 * @property {string}  tipo_origem              — TIPOS_ORIGEM_CENARIO.* (manual|duplicacao|workflow|isa|importacao)
 * @property {boolean} favorito                 — ★ (único por EC — regra do cenarioService)
 * @property {boolean} [escolhido_pelo_cliente] — sinalização explícita do cenário que o cliente
 *   escolheu na Negociação (único por EC — mesma mecânica de `favorito`; mig 210, 2026-08-17)
 * @property {number}  [desconto_percentual]    — desconto negociado, 0-100 (mig 210)
 * @property {number}  [imposto_percentual]     — alíquota de imposto aplicada, 0-100 (mig 210)
 * @property {number}  ordem_apresentacao       — ordem manual dos cards (independente de `indice`)
 * @property {string}  estudo_comercial_id      — EC pai (1 EC → N cenários)
 * @property {string}  tipo_atendimento
 * @property {string}  tipo_precificacao        — vocabulário do pricingEngine
 * @property {number}  valor_plantao
 * @property {string}  periodicidade
 * @property {Array}   [dias_selecionados]
 * @property {number}  [quantidade_personalizada]
 * @property {object}  [resultado_pricing]      — retorno CRU do pricingEngine (valorMensal, quantidadePlantoes, detalhamento…)
 * @property {object}  [memoria_calculo]
 * @property {Array}   [itens_complementares]   — itens VIVOS do cenário (Modelo B; espelhados em proposta_itens na escolha)
 * @property {string}  [observacoes]
 * — timeline/comentários/anexos: polimórficos (timeline_events / atividades_comerciais / documento_vinculos com entity_type='cenario')
 */

import {
  SM_ERROR_CODES,
  SM_MESSAGES,
  STATUS_SIMULACAO,
  STATUS_CENARIO,
  TIPOS_ORIGEM_CENARIO,
  resultadoSucesso,
  resultadoErro,
} from './errorCodes.js';

// ─── Tabela de transições de status ──────────────────────────────────────────
// Máquina oficial do Cenário (R2.1, mig 106) — SUPERSET das transições da
// mig 041: todos os caminhos antigos continuam válidos (compatibilidade com
// GERAR_PROPOSTA_RASCUNHO e dados existentes); os estados novos entram no
// meio do funil. `arquivado` é o terminal oficial; `descartado` (LEGACY)
// permanece alcançável apenas para não quebrar fluxos antigos.

const TRANSICOES_VALIDAS = Object.freeze({
  [STATUS_SIMULACAO.RASCUNHO]:      [STATUS_SIMULACAO.CALCULADO, STATUS_SIMULACAO.ARQUIVADO, STATUS_SIMULACAO.DESCARTADO],
  [STATUS_SIMULACAO.CALCULADO]:     [STATUS_SIMULACAO.EM_NEGOCIACAO, STATUS_SIMULACAO.SELECIONADO, STATUS_SIMULACAO.APROVADO, STATUS_SIMULACAO.RASCUNHO, STATUS_SIMULACAO.ARQUIVADO, STATUS_SIMULACAO.DESCARTADO],
  [STATUS_SIMULACAO.EM_NEGOCIACAO]: [STATUS_SIMULACAO.ENVIADO, STATUS_SIMULACAO.SELECIONADO, STATUS_SIMULACAO.APROVADO, STATUS_SIMULACAO.RASCUNHO, STATUS_SIMULACAO.ARQUIVADO],
  [STATUS_SIMULACAO.ENVIADO]:       [STATUS_SIMULACAO.SELECIONADO, STATUS_SIMULACAO.APROVADO, STATUS_SIMULACAO.ARQUIVADO],
  [STATUS_SIMULACAO.SELECIONADO]:   [STATUS_SIMULACAO.APROVADO, STATUS_SIMULACAO.ENVIADO, STATUS_SIMULACAO.ARQUIVADO],
  [STATUS_SIMULACAO.APROVADO]:      [STATUS_SIMULACAO.ARQUIVADO, STATUS_SIMULACAO.DESCARTADO], // nunca editado (R2.2)
  [STATUS_SIMULACAO.ARQUIVADO]:     [], // terminal oficial
  [STATUS_SIMULACAO.DESCARTADO]:    [], // terminal LEGACY (= arquivado)
});

// R2.2 — estados IMUTÁVEIS: uma vez comunicado ao cliente (enviado/
// selecionado) ou decidido (aprovado/arquivado), o cenário NUNCA é editado;
// alteração = duplicar → nova versão (mesmo princípio do Documento Vivo).
const STATUS_IMUTAVEIS = Object.freeze(new Set([
  STATUS_SIMULACAO.ENVIADO, STATUS_SIMULACAO.SELECIONADO,
  STATUS_SIMULACAO.APROVADO, STATUS_SIMULACAO.ARQUIVADO, STATUS_SIMULACAO.DESCARTADO,
]));

/** Normaliza o LEGACY `descartado` para o terminal oficial `arquivado` (leitura/UI). */
export function normalizarStatusCenario(status) {
  return status === STATUS_SIMULACAO.DESCARTADO ? STATUS_SIMULACAO.ARQUIVADO : status;
}

/** true se o cenário está num estado imutável (R2.2). */
export function ehImutavel(status) {
  return STATUS_IMUTAVEIS.has(status);
}

/** true se o status é terminal (arquivado/descartado). */
export function ehTerminal(status) {
  return (TRANSICOES_VALIDAS[status] || []).length === 0 && status in TRANSICOES_VALIDAS;
}

// ─── Predicados semânticos (Refinamentos pré-UI, homologação 2026-07-13) ─────
// A UI e o cenarioService NUNCA comparam status diretamente — sempre por
// estes predicados (fonte única da regra; mesmo racional de edicaoBloqueada
// no propostaVersioningEngine).

/** Cenário pode ser EDITADO? Apenas antes de ser comunicado (R2.2). */
export function podeEditar(status) {
  return status in TRANSICOES_VALIDAS && !ehImutavel(status);
}

/** Cenário pode ser DUPLICADO? Sempre — inclusive arquivados/aprovados
 *  (duplicar um histórico é exatamente o fluxo "Cenário Base", R2.6). */
export function podeDuplicar(status) {
  return status in TRANSICOES_VALIDAS;
}

/** Cenário pode ser ARQUIVADO? Quando a máquina de estados permite a transição. */
export function podeArquivar(status) {
  return (TRANSICOES_VALIDAS[status] || []).includes(STATUS_SIMULACAO.ARQUIVADO);
}

/** Cenário pode ser EXCLUÍDO DEFINITIVAMENTE? (Bloco C — regra de DOMÍNIO.)
 *  Apenas rascunho/calculado. Enviado/selecionado/aprovado NUNCA (histórico
 *  comercial); arquivado permanece arquivado (nada é perdido).
 *  HARDENING PÓS-CORREÇÕES (19/08/2026) — comentário corrigido: a restrição
 *  adicional "Base nunca é excluído" (SM012) foi REMOVIDA do domínio em
 *  2026-08-17 (CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA, missão §10-11
 *  — ver `cenarioService.excluirCenario`). O Cenário Base segue hoje
 *  exatamente este mesmo predicado, sem exceção — este comentário afirmava
 *  o oposto do comportamento real do `cenarioService`, divergência
 *  encontrada e corrigida nesta missão de hardening (achado adjacente à
 *  correção de `CenariosSection.jsx`, que ainda bloqueava a exclusão do
 *  Base só na UI). */
export function podeExcluir(status) {
  return status === STATUS_SIMULACAO.RASCUNHO || status === STATUS_SIMULACAO.CALCULADO;
}

/**
 * E2.2 — INVARIANTES DO DOMÍNIO de uma lista de cenários irmãos (mesma
 * negociação). PURA — fonte única consumida pelo ScenarioInvariantTest e
 * pelo cenarioService ao registrar a decisão de vencedor. Devolve a lista
 * de violações (vazia = modelo íntegro):
 *   - no máximo UM cenário aprovado (vencedor único — Decisão 3);
 *   - no máximo UM favorito (R2.6);
 *   - exatamente UM Cenário Base identificável quando a lista não é vazia.
 */
export function validarInvariantesDeCenarios(cenarios = []) {
  const violacoes = [];
  const aprovados = cenarios.filter((c) => normalizarStatusCenario(c.status) === STATUS_SIMULACAO.APROVADO);
  if (aprovados.length > 1) {
    violacoes.push(`vencedor único violado: ${aprovados.length} cenários aprovados (${aprovados.map((c) => c.codigo || c.id).join(', ')})`);
  }
  const favoritos = cenarios.filter((c) => !!c.favorito);
  if (favoritos.length > 1) {
    violacoes.push(`favorito único violado: ${favoritos.length} favoritos`);
  }
  if (cenarios.length > 0 && !encontrarCenarioBase(cenarios)) {
    violacoes.push('nenhum Cenário Base identificável');
  }
  // Ajuste da homologação E2.2 — 3 invariantes de integridade adicionais
  // (só valores PRESENTES contam: cenários em memória, ainda sem código/
  // ordem/EC, não geram falso positivo):
  // 6º — códigos CEN únicos (identidade funcional nunca colide).
  const codigos = cenarios.map((c) => c.codigo).filter(Boolean);
  const codigosDuplicados = codigos.filter((v, i) => codigos.indexOf(v) !== i);
  if (codigosDuplicados.length > 0) {
    violacoes.push(`código duplicado: ${[...new Set(codigosDuplicados)].join(', ')}`);
  }
  // 7º — ordem_apresentacao sem duplicatas (posição visual é única).
  const ordens = cenarios.map((c) => c.ordem_apresentacao).filter((v) => v != null && v !== 0);
  const ordensDuplicadas = ordens.filter((v, i) => ordens.indexOf(v) !== i);
  if (ordensDuplicadas.length > 0) {
    violacoes.push(`ordem_apresentacao duplicada: ${[...new Set(ordensDuplicadas)].join(', ')}`);
  }
  // 8º — todos pertencem ao MESMO Estudo Comercial (nunca misturar negociações).
  const estudos = [...new Set(cenarios.map((c) => c.estudo_comercial_id).filter(Boolean))];
  if (estudos.length > 1) {
    violacoes.push(`cenários de negociações diferentes misturados: ${estudos.join(', ')}`);
  }
  return violacoes;
}

/**
 * Aplica a regra do FAVORITO ÚNICO a uma lista de cenários (R2.6/R4.3):
 * marca apenas o alvo (ou desmarca todos, se `favorito=false`). PURA —
 * fonte única da regra, usada pelo cenarioService (persistidos, com IO por
 * registro) e pela UI (cenários em memória, decisão P1) — a auditoria do
 * Bloco C encontrou essa regra replicada na CenariosSection e a consolidou
 * aqui. Favorito é SEMPRE só preferência visual do operador — nunca
 * participa de decisão automática (regra congelada R4.3).
 */
export function aplicarFavoritoUnicoNaLista(cenarios = [], chaveAlvo, favorito = true) {
  return cenarios.map((c) => ({
    ...c,
    favorito: favorito ? (c.id || c._key) === chaveAlvo : false,
  }));
}

/**
 * CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — aplica a regra
 * do CENÁRIO ESCOLHIDO PELO CLIENTE (único por EC) a uma lista de cenários.
 * MESMA mecânica de `aplicarFavoritoUnicoNaLista` (acima) — reuso do padrão
 * já provado (missão §4), não uma regra nova. Deliberadamente um campo
 * separado de `favorito`: `favorito` é o palpite PRIVADO do operador
 * (nunca decide nada — R4.3); `escolhido_pelo_cliente` é a sinalização
 * EXPLÍCITA do que o cliente de fato escolheu durante a Negociação (missão
 * §13-17) — os dois coexistem e podem apontar para cenários diferentes.
 * PURA — nunca trava edição (diferente de `status='selecionado'`, que R2.2
 * mantém imutável; ver migration 210 para a justificativa completa).
 */
export function aplicarEscolhaClienteUnicaNaLista(cenarios = [], chaveAlvo, escolhido = true) {
  return cenarios.map((c) => ({
    ...c,
    escolhido_pelo_cliente: escolhido ? (c.id || c._key) === chaveAlvo : false,
  }));
}

/**
 * Identifica o CENÁRIO BASE de uma lista de irmãos — regra de DOMÍNIO
 * (Bloco C: movida da UI para cá; a UI apenas consome via cenarioService).
 * Base = a origem da negociação: em memória, o card `_key:'base'`;
 * persistido, o registro mais antigo SEM linhagem (`cenario_origem_id`
 * vazio). Fallback: o primeiro da lista. PURA.
 */
export function encontrarCenarioBase(cenarios = []) {
  const emMemoria = cenarios.find((c) => c._key === 'base');
  if (emMemoria) return emMemoria;
  const semLinhagem = cenarios
    .filter((c) => !c.cenario_origem_id)
    .sort((a, b) => String(a.created || '').localeCompare(String(b.created || '')));
  return semLinhagem[0] || cenarios[0] || null;
}

// ─── Validações públicas ──────────────────────────────────────────────────────

/**
 * Valida os campos obrigatórios para criação de um cenário de simulação.
 * Modo strict (default): exige todos os campos incluindo valor_plantao.
 * Modo parcial (opcoes.parcial=true): permite criação sem valor_plantao
 *   (simulação nasce em rascunho, pricing será calculado depois).
 *
 * @param {{ estudo_comercial_id?: string, titulo?: string,
 *           tipo_atendimento?: string, valor_plantao?: number }} dados
 * @param {{ parcial?: boolean }} opcoes
 */
export function validarCriacaoSimulacao(dados = {}, opcoes = {}) {
  if (!dados.estudo_comercial_id) {
    return resultadoErro(SM_ERROR_CODES.SM001);
  }
  if (!dados.titulo || !String(dados.titulo).trim()) {
    return resultadoErro(SM_ERROR_CODES.SM002);
  }
  if (!dados.tipo_atendimento || !String(dados.tipo_atendimento).trim()) {
    return resultadoErro(SM_ERROR_CODES.SM003);
  }
  // valor_plantao é obrigatório apenas em modo strict (criação manual pelo operador)
  if (!opcoes.parcial && (!dados.valor_plantao || Number(dados.valor_plantao) <= 0)) {
    return resultadoErro(SM_ERROR_CODES.SM004);
  }
  return resultadoSucesso(true);
}

/**
 * Valida se um cenário existente pode ser editado.
 * Cenários aprovados e descartados são imutáveis.
 *
 * @param {{ status: string }} simulacaoAtual
 */
export function validarEdicaoSimulacao(simulacaoAtual = {}) {
  if (simulacaoAtual.status === STATUS_SIMULACAO.APROVADO) {
    return resultadoErro(SM_ERROR_CODES.SM007);
  }
  if (simulacaoAtual.status === STATUS_SIMULACAO.DESCARTADO || simulacaoAtual.status === STATUS_SIMULACAO.ARQUIVADO) {
    return resultadoErro(SM_ERROR_CODES.SM008);
  }
  // R2.2 (mig 106): enviado/selecionado = comunicado ao cliente = imutável.
  if (ehImutavel(simulacaoAtual.status)) {
    return resultadoErro(SM_ERROR_CODES.SM009);
  }
  return resultadoSucesso(true);
}

// ─── Construtores puros de duplicação/versão (R2.2/R2.6, mig 106) ───────────

/**
 * CAMPOS_COMERCIAIS_CENARIO — constante OFICIAL do domínio (Refinamento 3):
 * o conjunto de campos que definem comercialmente um cenário. Fonte única
 * para duplicação/nova versão AQUI e para os futuros consumidores: snapshot
 * (`snapshot_comercial.opcoes[]`, Bloco B), Comparador, Documento da
 * Proposta, Financeiro (espelhamento) e ISA. Alterar esta lista é alterar
 * a definição comercial de um cenário — exige revisão de todos eles.
 */
// 2026-08-17 (Correção e Evolução dos Cenários) — `desconto_percentual` e
// `imposto_percentual` (migration 210) entram no conjunto: são dados
// comerciais do cenário, no mesmo sentido de `valor_plantao` — uma
// duplicação/nova versão deve herdá-los como parte de "o que descreve
// comercialmente" a alternativa (alterar esta lista exige revisão dos
// consumidores — R3.4).
export const CAMPOS_COMERCIAIS_CENARIO = Object.freeze([
  'estudo_comercial_id', 'tipo_atendimento', 'tipo_precificacao', 'valor_plantao',
  'periodicidade', 'dias_selecionados', 'quantidade_personalizada',
  'data_inicio_periodo', 'data_fim_periodo', 'observacoes', 'itens_complementares',
  'desconto_percentual', 'imposto_percentual',
]);

// CORREÇÃO 2026-08-17 (regressão relatada: "criar um cenário altera o
// Cenário Base"): campos-array (`dias_selecionados`, `itens_complementares`)
// eram copiados POR REFERÊNCIA (`clone[c] = origem[c]`) — o cenário novo e o
// de origem passavam a apontar para o MESMO array/objetos em memória.
// Nenhuma regra de negócio explora a violação hoje (nada muta esses arrays
// in-place — sempre substituição), mas é exatamente o padrão que a missão
// pede para eliminar por completo (§2/§8/§30: "não compartilhar referências
// mutáveis entre cenários", investigação obrigatória de shallow copy).
// Clonagem profunda rasa (um nível) é suficiente: os únicos aninhados são
// arrays de primitivos (`dias_selecionados`) e arrays de objetos-folha sem
// aninhamento adicional (`itens_complementares`).
function clonarCamposComerciais(origem = {}) {
  const clone = {};
  CAMPOS_COMERCIAIS_CENARIO.forEach((campo) => {
    const valor = origem[campo];
    if (valor === undefined) return;
    if (Array.isArray(valor)) {
      clone[campo] = valor.map((item) => (item && typeof item === 'object' ? { ...item } : item));
    } else {
      clone[campo] = valor;
    }
  });
  return clone;
}

/**
 * Monta o payload de DUPLICAÇÃO (variação independente — R2.6 "Cenário Base
 * → duplicar → ajustar"). 100% PURO e DETERMINÍSTICO — quem grava, gera
 * título e fornece datas é o cenarioService. A cópia nasce em rascunho,
 * versão 1 de nova linhagem, SEM pricing (será recalculado), sem favorito.
 *
 * @param {Scenario} origem
 * @param {{ titulo: string, operadorId?: string }} opcoes — `titulo` é
 *   responsabilidade do SERVICE (geradorTitulo) — o engine não inventa texto.
 */
export function montarPayloadDuplicacao(origem = {}, { titulo, operadorId } = {}) {
  return {
    ...clonarCamposComerciais(origem),
    titulo: titulo || origem.titulo || '',
    status: STATUS_SIMULACAO.RASCUNHO,
    resultado_pricing: null,
    memoria_calculo: null,
    favorito: false,
    // 2026-08-17: a cópia é uma alternativa NOVA e independente — nunca nasce
    // como "a escolha do cliente" (mesma regra de `favorito` acima).
    escolhido_pelo_cliente: false,
    versao: 1,
    cenario_origem_id: origem.id || '',
    tipo_origem: TIPOS_ORIGEM_CENARIO.DUPLICACAO,
    criado_por: operadorId || '',
  };
}

/**
 * Monta o payload de NOVA VERSÃO (substitui um cenário IMUTÁVEL da MESMA
 * linhagem — R2.2/R2.10: a menor unidade comercial versionável). Exige
 * motivo (SM010, auditoria). 100% PURO e DETERMINÍSTICO: `dataVersao` vem
 * do chamador (o engine nunca lê o relógio). O cenarioService arquiva a origem.
 *
 * @param {Scenario} origem
 * @param {{ motivo: string, operadorId?: string, dataVersao: string }} opcoes
 */
export function montarPayloadNovaVersao(origem = {}, { motivo, operadorId, dataVersao } = {}) {
  if (!motivo || !String(motivo).trim()) {
    return resultadoErro(SM_ERROR_CODES.SM010);
  }
  return resultadoSucesso({
    ...clonarCamposComerciais(origem),
    titulo: origem.titulo || '',
    status: STATUS_SIMULACAO.RASCUNHO,
    resultado_pricing: null,
    memoria_calculo: null,
    favorito: !!origem.favorito, // a nova versão herda a marcação de tendência
    // 2026-08-17: a nova versão É o mesmo cenário evoluindo (R2.10) — herda a
    // escolha do cliente exatamente como herda o favorito, acima.
    escolhido_pelo_cliente: !!origem.escolhido_pelo_cliente,
    versao: (Number(origem.versao) || 1) + 1,
    data_versao: dataVersao || null,
    motivo_versao: String(motivo).trim(),
    cenario_origem_id: origem.id || '',
    tipo_origem: origem.tipo_origem || TIPOS_ORIGEM_CENARIO.MANUAL,
    criado_por: operadorId || '',
  });
}

/** Gera o próximo código funcional (CEN-NN) a partir do maior existente. PURO.
 *
 * MELHORIA (2026-08-20, a pedido do usuário): formato encurtado de CEN-NNNNNN
 * (6 dígitos, ex.: CEN-000001) para CEN-NN (2 dígitos, ex.: CEN-01). Só afeta
 * cenários criados a partir de agora — por decisão explícita, os já
 * existentes no banco mantêm o código antigo (CEN-000001 etc.), sem
 * migração/reformatação retroativa. `padStart(2, ...)` é um MÍNIMO, não um
 * teto: a partir do 100º cenário o código cresce naturalmente para 3 dígitos
 * (CEN-100, CEN-101...) sem intervenção — mesmo mecanismo de crescimento que
 * o formato anterior já tinha com 6 dígitos, só com um piso menor. */
export function proximoCodigoCenario(maiorCodigoExistente) {
  const seq = parseInt(String(maiorCodigoExistente || '').split('-').pop(), 10) || 0;
  return `CEN-${String(seq + 1).padStart(2, '0')}`;
}

/**
 * Valida uma transição de status de um cenário.
 *
 * @param {string} statusAtual
 * @param {string} statusNovo
 */
export function validarTransicaoStatus(statusAtual, statusNovo) {
  const permitidas = TRANSICOES_VALIDAS[statusAtual];
  if (!permitidas || !permitidas.includes(statusNovo)) {
    return resultadoErro(SM_ERROR_CODES.SM005,
      `Transição "${statusAtual}" → "${statusNovo}" não é permitida.`);
  }
  return resultadoSucesso({ statusAnterior: statusAtual, statusNovo });
}

/**
 * Valida se um cenário pode ser aprovado — precisa ter resultado_pricing.
 *
 * @param {{ status: string, resultado_pricing?: object }} simulacao
 */
export function validarAprovacao(simulacao = {}) {
  // Precisa estar no status 'calculado' para aprovar
  const transicao = validarTransicaoStatus(simulacao.status, STATUS_SIMULACAO.APROVADO);
  if (!transicao.ok) return transicao;

  // Precisa ter pricing calculado
  if (!simulacao.resultado_pricing || Object.keys(simulacao.resultado_pricing || {}).length === 0) {
    return resultadoErro(SM_ERROR_CODES.SM006);
  }

  return resultadoSucesso(true);
}

/**
 * Retorna as transições possíveis a partir de um status.
 *
 * @param {string} statusAtual
 * @returns {string[]}
 */
export function transicoesDisponiveis(statusAtual) {
  return TRANSICOES_VALIDAS[statusAtual] || [];
}

/**
 * Retorna o status inicial de um cenário recém-criado.
 */
export function statusInicial() {
  return STATUS_SIMULACAO.RASCUNHO;
}

// ─── Exports nomeados ─────────────────────────────────────────────────────────

export {
  SM_ERROR_CODES, SM_MESSAGES, STATUS_SIMULACAO, STATUS_CENARIO,
  TIPOS_ORIGEM_CENARIO, resultadoSucesso, resultadoErro,
};
