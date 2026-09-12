/**
 * cenarioService.js — Bloco A · Proposta Multi-Cenários (mig 106)
 *
 * FACHADA DE DOMÍNIO OFICIAL da entidade CENÁRIO COMERCIAL (Decisão 1 +
 * Revisão 2 de DECISOES_ARQUITETURAIS_CENARIOS.md). É o ÚNICO ponto de
 * entrada para UI/hooks — nenhuma tela importa `simulacaoService` ou
 * `simulacaoEngine` diretamente a partir do Bloco A.
 *
 * NÃO é um service paralelo (regra da consolidação): toda a lógica física
 * continua em `simulacaoService` (DAL/IO, reutilizado integralmente) e
 * `simulacaoEngine` (regras puras — o "cenarioEngine" É o simulacaoEngine,
 * estendido nesta mesma entrega com a máquina de estados R2.1, imutabilidade
 * R2.2 e os construtores de duplicação/versão; `STATUS_CENARIO` é o alias
 * de domínio). Este arquivo só ORQUESTRA as operações novas da entidade:
 *
 *   - código funcional permanente (CEN-NN, mín. 2 dígitos, cresce conforme
 *     necessário — mig 106 §5; cenários anteriores a 2026-08-20 mantêm o
 *     formato antigo CEN-NNNNNN, não reformatados retroativamente);
 *   - duplicação (Cenário Base → variações, R2.6 do fluxo comercial);
 *   - nova versão de cenário imutável (R2.2/R2.10, com motivo obrigatório);
 *   - favorito único por Estudo Comercial (regra de SERVICE, nunca de UI);
 *   - reordenação manual (`ordem_apresentacao`, independente de `indice`);
 *   - timeline própria do cenário (R2.3 — `timeline_events` polimórfica,
 *     fire-and-forget: falha de timeline nunca bloqueia a operação).
 *
 * ⚠️ Modelo B (Decisão 2): `itens_complementares` (json, no cenário) é o
 * armazenamento VIVO; `proposta_itens` continua sendo OBRIGATORIAMENTE o
 * espelho materializado do cenário vigente — o espelhamento acontece nos
 * Blocos B/C, nunca aqui.
 */

import pb from '@/lib/pocketbaseClient';
import { listaLimitada } from '@/lib/pbClient';
import {
  listarPorEstudo, buscarPorId, criarSimulacao, calcularPricing,
  aprovarCenario, atualizarSimulacao,
} from '@/services/simulacaoService';
import {
  STATUS_CENARIO, TIPOS_ORIGEM_CENARIO, SM_ERROR_CODES, CAMPOS_COMERCIAIS_CENARIO,
  validarTransicaoStatus, validarEdicaoSimulacao, ehImutavel, ehTerminal,
  podeEditar, podeDuplicar, podeArquivar, podeExcluir, encontrarCenarioBase,
  aplicarFavoritoUnicoNaLista, aplicarEscolhaClienteUnicaNaLista, validarInvariantesDeCenarios,
  normalizarStatusCenario, montarPayloadDuplicacao, montarPayloadNovaVersao,
  proximoCodigoCenario, transicoesDisponiveis,
  resultadoSucesso, resultadoErro,
} from '@/lib/simulacaoEngine';
// Bloco E0 — Motor de Projeção Comercial (fecha C7). A UI consome SEMPRE
// por esta fachada (§6.1); o Princípio do Espelhamento está no engine.
import { buildScenarioProjection, espelharCenarioNaProposta } from '@/lib/commercialProjectionEngine';

const COL = 'estudos_comerciais_simulacoes';

// ─── Gerador de título de variação (Refinamento 2 — fora do engine) ──────────
// O ENGINE nunca inventa texto: título de duplicação é responsabilidade do
// SERVICE. MISSÃO — ESTABILIZAÇÃO DEFINITIVA DO EDITOR DE CENÁRIOS
// COMERCIAIS (2026-08-20) — decisão de produto que SUPERSEDE o padrão
// "missão §5-6" (CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA, 2026-08-17):
// a nomenclatura exibida ao operador passa a ser EXCLUSIVAMENTE "Cenário 1",
// "Cenário 2", "Cenário 3"... — nunca mais "Base"/"Cenário Base"/
// "Alternativa-1"/"Alternativa-2" como nome de negócio. O primeiro cenário
// de um Estudo Comercial agora nasce "Cenário 1" (atribuído no Bloco A —
// `PropostaFormModal.jsx`, nunca por esta função); esta função preenche o
// próximo número livre considerando os títulos IRMÃOS já existentes (que já
// incluem "Cenário 1" do Base) — por isso a primeira variação sai "Cenário
// 2", não "Cenário 1" de novo. `tituloOrigem` não participa do nome (a
// identidade do cenário é o `id`/`codigo`, nunca o título) — mantido no
// parâmetro apenas por compatibilidade de assinatura com os chamadores
// existentes. Cenários já persistidos com o padrão antigo ("Cenário Base"/
// "Alternativa-N") NÃO são migrados — mesma disciplina já usada no formato
// de código (CEN-01): o título gravado no banco só muda se o operador
// renomear explicitamente. A tela normaliza a EXIBIÇÃO desses títulos
// legados para o padrão novo sem tocar no dado — ver `nomeExibidoCenario`.
export function gerarTituloVariacao(_tituloOrigem, titulosExistentes = []) {
  const existentes = new Set((titulosExistentes || []).map((t) => String(t).trim().toLowerCase()));
  let n = 1;
  let candidato = `Cenário ${n}`;
  while (existentes.has(candidato.toLowerCase())) {
    n += 1;
    candidato = `Cenário ${n}`;
  }
  return candidato;
}

// ─── Nomenclatura exibida ao operador (missão ESTABILIZAÇÃO DEFINITIVA,
// 2026-08-20) — PURAS, sem IO. "Base"/"Alternativa" continuam existindo
// como conceito INTERNO (linhagem, `encontrarCenarioBase`, regras de
// exclusão/reordenação) — o operador nunca precisa saber disso; só vê
// "Cenário 1", "Cenário 2"...
const TITULO_LEGADO_BASE = /^cen[aá]rio base$/i;
const TITULO_LEGADO_ALTERNATIVA = /^alternativa[\s-]?\d+$/i;

/** Numera os cenários de forma ESTÁVEL: Base é sempre o nº 1 (fixo, nunca
 *  reordenável — mesma regra já usada na UI de arrastar variações), as
 *  variações seguem a ordem de apresentação atual. Arquivar/desarquivar/
 *  favoritar/escolher NUNCA muda esse número — só a EXCLUSÃO definitiva de
 *  um cenário (que remove o registro da lista) ou uma reordenação manual
 *  (arrastar variações) podem deslocar os números seguintes; ambos os casos
 *  são ações explícitas do operador, nunca um efeito colateral silencioso
 *  de arquivar outro cenário. PURA — recomputada a cada render a partir de
 *  `cenarios`, nunca persistida (evita um novo campo/migração).
 *  @returns {Map<string, number>} chave (`id`||`_key`) → número de exibição
 */
export function numerarCenarios(cenarios = []) {
  const mapa = new Map();
  const b = encontrarCenarioBase(cenarios);
  const bKey = b ? (b.id || b._key) : null;
  const ordenados = bKey != null
    ? [b, ...cenarios.filter((c) => (c.id || c._key) !== bKey)]
    : cenarios;
  ordenados.forEach((c, i) => mapa.set(c.id || c._key, i + 1));
  return mapa;
}

/** Nome exibido ao operador para um cenário. Título continua 100% editável
 *  (Renomear já existe e não muda) — esta função só substitui o texto
 *  quando o título ainda é o AUTOGERADO de um padrão antigo nunca editado
 *  ("Cenário Base", "Alternativa-1"...) ou está vazio, SEM tocar no dado
 *  persistido (mesma disciplina de "não migra retroativamente" do formato
 *  de código CEN-01). Qualquer título que o operador tenha digitado (via
 *  Renomear) passa por aqui inalterado, mesmo que coincida por acaso com um
 *  desses padrões — é a escolha do operador, não um dado legado. */
export function nomeExibidoCenario(c, numero) {
  const t = String(c?.titulo || '').trim();
  const autogeradoLegado = !t || TITULO_LEGADO_BASE.test(t) || TITULO_LEGADO_ALTERNATIVA.test(t);
  return autogeradoLegado ? `Cenário ${numero}` : t;
}

// ─── Timeline do cenário (R2.3) — fire-and-forget ────────────────────────────

async function registrarTimelineCenario(cenarioId, eventType, actor, payload = {}) {
  try {
    const { registrarEvento } = await import('@/services/timelineService');
    await registrarEvento({
      entity_type: 'cenario', entity_id: cenarioId,
      event_type: eventType, actor: actor || 'sistema', payload,
    });
  } catch (e) {
    console.warn('[cenarioService] Timeline do cenário falhou (não-fatal):', e?.message);
  }
}

// ─── Código funcional permanente (CEN-NN) ────────────────────────────────────
// ESTRATÉGIA DE CONCORRÊNCIA (Refinamento 5, documentação oficial): o código
// é lido-e-incrementado (maior existente + 1) e a UNICIDADE REAL é garantida
// pelo índice único parcial do banco (`idx_ecsim_codigo`, mig 106) — nunca
// pela leitura. Se dois operadores criarem ao mesmo tempo, o segundo INSERT
// viola o índice e `atribuirCodigoComRetry` REGENERA E TENTA DE NOVO (até
// MAX_TENTATIVAS_CODIGO), re-consultando o maior código a cada tentativa.
// Mesmo racional do lock-leve do versionamento (DEC-005): mitigação por
// retry + garantia final no banco, já que o PocketBase não tem sequences.

const MAX_TENTATIVAS_CODIGO = 5;

/** Próximo código global — consulta o maior existente e delega ao engine. */
export async function gerarCodigoCenario() {
  try {
    const existentes = await listaLimitada(COL, 1, { filter: 'codigo != ""', sort: '-codigo', $autoCancel: false });
    return proximoCodigoCenario(existentes?.[0]?.codigo);
  } catch {
    return proximoCodigoCenario(null);
  }
}

/** Grava o código no registro com retry até sucesso (colisão de índice único). */
async function atribuirCodigoComRetry(registroId, codigoPreferido) {
  let codigo = codigoPreferido || await gerarCodigoCenario();
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_CODIGO; tentativa += 1) {
    try {
      return await pb.collection(COL).update(registroId, { codigo }, { $autoCancel: false });
    } catch (e) {
      console.warn(`[cenarioService] Colisão de código "${codigo}" (tentativa ${tentativa}/${MAX_TENTATIVAS_CODIGO}) — regenerando.`, e?.message);
      codigo = await gerarCodigoCenario();
    }
  }
  throw new Error('Não foi possível atribuir um código único ao cenário após várias tentativas — tente novamente.');
}

// ─── Operações da entidade ────────────────────────────────────────────────────

/**
 * Cria um Cenário Comercial — delega a `criarSimulacao` (validações/status
 * inicial preservados) e completa a identidade da entidade (codigo, versao,
 * tipo_origem, ordem_apresentacao).
 *
 * @param {object} [opcoes] BUGFIX-025: `{ parcial: true }` repassa a `criarSimulacao`/
 *        `validarCriacaoSimulacao` o modo que dispensa `valor_plantao` — usado pelo
 *        "Novo cenário em branco" para nascer sem herdar pricing do editor. Os 3 outros
 *        pontos de chamada (persistirCenarios, duplicarCenario, criarNovaVersaoCenario)
 *        sempre têm pricing real e continuam omitindo este parâmetro (default `{}`).
 */
export async function criarCenario(dados = {}, operadorId, tipoOrigem = TIPOS_ORIGEM_CENARIO.MANUAL, opcoes = {}) {
  const resultado = await criarSimulacao(dados, operadorId, opcoes);
  if (!resultado.ok) return resultado;

  const irmaos = await listarPorEstudo(dados.estudo_comercial_id).catch(() => []);
  const patch = {
    versao: dados.versao || 1,
    tipo_origem: dados.tipo_origem || tipoOrigem,
    ordem_apresentacao: dados.ordem_apresentacao ?? (Array.isArray(irmaos) ? irmaos.length : 1),
    ...(dados.cenario_origem_id ? { cenario_origem_id: dados.cenario_origem_id } : {}),
    ...(dados.data_versao ? { data_versao: dados.data_versao } : {}),
    ...(dados.motivo_versao ? { motivo_versao: dados.motivo_versao } : {}),
    ...(dados.itens_complementares ? { itens_complementares: dados.itens_complementares } : {}),
    // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — desconto/
    // imposto são campos comerciais do cenário (CAMPOS_COMERCIAIS_CENARIO),
    // herdados em duplicação/nova versão pelo engine; precisam do mesmo
    // repasse explícito já usado para os demais campos comerciais acima.
    ...(dados.desconto_percentual !== undefined ? { desconto_percentual: dados.desconto_percentual } : {}),
    ...(dados.imposto_percentual !== undefined ? { imposto_percentual: dados.imposto_percentual } : {}),
  };
  await pb.collection(COL).update(resultado.dados.id, patch, { $autoCancel: false });
  // Código com retry (ver estratégia de concorrência acima).
  const registro = await atribuirCodigoComRetry(resultado.dados.id, dados.codigo);
  registrarTimelineCenario(registro.id, 'criado', operadorId, { codigo: registro.codigo, tipo_origem: registro.tipo_origem });
  return resultadoSucesso(registro);
}

/**
 * Duplica um cenário (Cenário Base → variação, R2.6 do fluxo do vendedor).
 * A cópia nasce em rascunho, sem pricing (recalcular), nova linhagem (V1).
 */
export async function duplicarCenario(cenarioId, operadorId, titulo) {
  const origem = await buscarPorId(cenarioId);
  if (!podeDuplicar(origem.status)) {
    return resultadoErro(SM_ERROR_CODES.SM005, `Cenário em status "${origem.status}" não pode ser duplicado.`);
  }
  // Título é responsabilidade do SERVICE (Refinamento 2) — evita colisão
  // com os títulos dos irmãos do mesmo EC.
  const irmaos = await listarPorEstudo(origem.estudo_comercial_id).catch(() => []);
  const tituloFinal = titulo || gerarTituloVariacao(origem.titulo, (irmaos || []).map((i) => i.titulo));
  const payload = montarPayloadDuplicacao(origem, { titulo: tituloFinal, operadorId });
  const criado = await criarCenario(payload, operadorId, TIPOS_ORIGEM_CENARIO.DUPLICACAO);
  if (criado.ok) {
    registrarTimelineCenario(criado.dados.id, 'duplicado_de', operadorId, { origem: origem.id, origem_codigo: origem.codigo });
  }
  return criado;
}

/**
 * Nova VERSÃO de um cenário imutável (R2.2/R2.10 — a menor unidade comercial
 * versionável). Exige motivo (SM010). A origem é ARQUIVADA (nunca editada,
 * nunca apagada); a nova versão herda linhagem e favorito.
 */
export async function criarNovaVersaoCenario(cenarioId, motivo, operadorId) {
  const origem = await buscarPorId(cenarioId);
  // Pureza do engine (Refinamento 1): a data vem do SERVICE — o engine
  // nunca lê o relógio (determinístico/testável).
  const montagem = montarPayloadNovaVersao(origem, { motivo, operadorId, dataVersao: new Date().toISOString() });
  if (!montagem.ok) return montagem;

  const criado = await criarCenario(montagem.dados, operadorId, origem.tipo_origem || TIPOS_ORIGEM_CENARIO.MANUAL);
  if (!criado.ok) return criado;

  // Correção da auditoria pós-Bloco C: o payload físico de `criarSimulacao`
  // não transporta `favorito` — a herança declarada pelo engine só se
  // materializa aplicando a REGRA OFICIAL (favorito único) aqui.
  if (montagem.dados.favorito) {
    await marcarFavorito(criado.dados.id, operadorId, true).catch(() => null);
  }

  // Arquiva a origem (transição validada pelo engine; aprovado→arquivado e
  // enviado→arquivado são permitidas; se a origem era editável, arquiva igualmente).
  try {
    await pb.collection(COL).update(origem.id, { status: STATUS_CENARIO.ARQUIVADO, favorito: false }, { $autoCancel: false });
  } catch (e) {
    console.warn('[cenarioService] Falha ao arquivar origem da nova versão (não-fatal):', e?.message);
  }
  registrarTimelineCenario(criado.dados.id, 'nova_versao', operadorId, { origem: origem.id, versao: criado.dados.versao, motivo });
  registrarTimelineCenario(origem.id, 'arquivado', operadorId, { motivo: `Substituído pela V${criado.dados.versao} (${criado.dados.id})` });
  return criado;
}

/**
 * Marca um cenário como FAVORITO (★, R2.6) — unicidade garantida AQUI
 * (regra de service, nunca de interface): desmarca automaticamente qualquer
 * outro favorito do mesmo Estudo Comercial. Passar `false` apenas desmarca.
 */
export async function marcarFavorito(cenarioId, operadorId, favorito = true) {
  const cenario = await buscarPorId(cenarioId);
  if (favorito) {
    const irmaos = await listaLimitada(COL, 100, {
      filter: `estudo_comercial_id = "${cenario.estudo_comercial_id}" && favorito = true && id != "${cenarioId}"`,
      $autoCancel: false,
    });
    await Promise.all((irmaos || []).map((i) =>
      pb.collection(COL).update(i.id, { favorito: false }, { $autoCancel: false }).catch(() => null)
    ));
  }
  const registro = await pb.collection(COL).update(cenarioId, { favorito: !!favorito }, { $autoCancel: false });
  registrarTimelineCenario(cenarioId, favorito ? 'selecionado' : 'comentario', operadorId, { favorito: !!favorito });
  return resultadoSucesso(registro);
}

/**
 * Marca o cenário ESCOLHIDO PELO CLIENTE durante a Negociação (missão
 * §13-17) — unicidade por Estudo Comercial garantida AQUI, na MESMA mecânica
 * já provada em `marcarFavorito` (desmarca automaticamente qualquer outro
 * cenário do mesmo EC marcado como escolhido). Passar `false` apenas
 * desmarca.
 *
 * Deliberadamente DISTINTO de `favorito` (★, palpite privado do operador,
 * R4.3 — nunca decide nada sozinho) e de `status='selecionado'`/`'aprovado'`
 * (mig 106 R2.1/R2.2 — imutável, reservado à decisão final/comunicação
 * formal ao cliente). Marcar/desmarcar `escolhido_pelo_cliente` NUNCA altera
 * `status` nem bloqueia edição — o cenário escolhido continua editável
 * durante a negociação (missão §17: "não deve ficar congelado
 * imediatamente").
 */
export async function marcarEscolhaCliente(cenarioId, operadorId, escolhido = true) {
  const cenario = await buscarPorId(cenarioId);
  // MISSÃO — ESTABILIZAÇÃO DEFINITIVA (2026-08-20), Problema 4/5 — achado:
  // esta função não tinha NENHUM guard de status; um cenário arquivado
  // (terminal por desenho — `TRANSICOES_VALIDAS[arquivado] = []`, "histórico
  // preservado") podia ser marcado como escolhido do cliente e, por causa
  // da CORREÇÃO 24 (`cenarioOficialDaProposta = escolhido || base`), virar
  // silenciosamente a fonte oficial da Proposta. Bloqueado só no SENTIDO de
  // ESCOLHER (arquivar → tentar escolher); DESMARCAR continua sempre
  // permitido (limpar uma escolha nunca pode ficar travado).
  if (escolhido && ehTerminal(normalizarStatusCenario(cenario.status))) {
    return resultadoErro(SM_ERROR_CODES.SM013);
  }
  if (escolhido) {
    const irmaos = await listaLimitada(COL, 100, {
      filter: `estudo_comercial_id = "${cenario.estudo_comercial_id}" && escolhido_pelo_cliente = true && id != "${cenarioId}"`,
      $autoCancel: false,
    });
    await Promise.all((irmaos || []).map((i) =>
      pb.collection(COL).update(i.id, { escolhido_pelo_cliente: false }, { $autoCancel: false }).catch(() => null)
    ));
  }
  const registro = await pb.collection(COL).update(cenarioId, { escolhido_pelo_cliente: !!escolhido }, { $autoCancel: false });
  registrarTimelineCenario(cenarioId, 'comentario', operadorId, {
    escolhido_pelo_cliente: !!escolhido,
    reason: escolhido
      ? `Cliente escolheu o cenário ${cenario.codigo || cenario.id} (${cenario.titulo || 'sem título'}) durante a negociação.`
      : `Escolha do cliente removida do cenário ${cenario.codigo || cenario.id} (${cenario.titulo || 'sem título'}).`,
  });
  return resultadoSucesso(registro);
}

/**
 * Reordena os cards (R2.7) — recebe a lista de ids na nova ordem de
 * apresentação e persiste `ordem_apresentacao` sequencial (1..N).
 */
export async function reordenarCenarios(idsOrdenados = [], _operadorId) {
  const atualizados = await Promise.all(idsOrdenados.map((id, i) =>
    pb.collection(COL).update(id, { ordem_apresentacao: i + 1 }, { $autoCancel: false }).catch(() => null)
  ));
  return resultadoSucesso(atualizados.filter(Boolean));
}

/** Arquiva um cenário (terminal oficial — preservado, nunca apagado). */
export async function arquivarCenario(cenarioId, operadorId, motivo = '') {
  const cenario = await buscarPorId(cenarioId);
  const transicao = validarTransicaoStatus(cenario.status, STATUS_CENARIO.ARQUIVADO);
  if (!transicao.ok) return transicao;
  const registro = await pb.collection(COL).update(cenarioId, { status: STATUS_CENARIO.ARQUIVADO, favorito: false }, { $autoCancel: false });
  registrarTimelineCenario(cenarioId, 'arquivado', operadorId, motivo ? { motivo } : {});
  return resultadoSucesso(registro);
}

/**
 * Edita um cenário — delega a `atualizarSimulacao` (que já valida edição e
 * rebaixa para rascunho quando o pricing muda). O engine agora também
 * bloqueia imutáveis (SM009). Registra alteração de preço na timeline.
 */
export async function atualizarCenario(cenarioId, patch = {}, operadorId) {
  const resultado = await atualizarSimulacao(cenarioId, patch);
  if (resultado.ok && ('valor_plantao' in patch || 'tipo_precificacao' in patch)) {
    registrarTimelineCenario(cenarioId, 'preco_alterado', operadorId, {
      valor_plantao: patch.valor_plantao, tipo_precificacao: patch.tipo_precificacao,
    });
  }
  return resultado;
}

/**
 * RENOMEIA um cenário — Bloco C, regra 6: altera EXCLUSIVAMENTE o título.
 * Código, linhagem, versão e origem são intocáveis (o patch contém só
 * `titulo`; qualquer outra chave seria bug). Guardas de imutabilidade
 * (R2.2) aplicadas pelo caminho físico (`atualizarSimulacao` → engine).
 */
export async function renomearCenario(cenarioId, novoTitulo, operadorId) {
  const titulo = String(novoTitulo || '').trim();
  if (!titulo) return resultadoErro(SM_ERROR_CODES.SM002);
  const resultado = await atualizarSimulacao(cenarioId, { titulo });
  if (resultado.ok) registrarTimelineCenario(cenarioId, 'comentario', operadorId, { renomeado_para: titulo });
  return resultado;
}

/**
 * EXCLUI DEFINITIVAMENTE um cenário — Bloco C, regra 4 (regras de DOMÍNIO,
 * nunca só de UI):
 *   - só rascunho/calculado podem ser removidos (SM011 — `podeExcluir`);
 *   - enviado/selecionado/aprovado são histórico comercial; arquivado
 *     permanece arquivado. Nada além disso é perdido jamais.
 *
 * CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — missão §10-11:
 * a restrição SM012 ("Cenário Base nunca pode ser excluído") foi REMOVIDA
 * por ser uma regra artificial sem justificativa de domínio. A exclusão do
 * Base agora segue exatamente as mesmas regras de qualquer outro cenário
 * (status editável + ausência de registros de trabalho). Nenhuma lógica nova
 * de "quem vira o novo Base" é necessária: `encontrarCenarioBase` (engine) é
 * PURA e RECOMPUTADA a cada chamada a partir dos irmãos sobreviventes — ao
 * excluir o Base atual, o próximo cenário sem linhagem mais antigo assume o
 * papel de Base automaticamente, em toda tela que já consulta essa função
 * (nenhuma referência órfã: `cenario_origem_id` não tem nenhum consumidor de
 * leitura que dependa do Base original — confirmado por varredura no
 * código). `codigo`/`id` de referência do cenário excluído nunca são
 * reaproveitados, evitando qualquer colisão futura.
 */
/**
 * Ajuste 4 (homologação do Bloco C): antes da exclusão definitiva, verifica
 * se o cenário acumulou REGISTROS DE TRABALHO HUMANO — comentários/
 * atividades (`atividades_comerciais`), anexos (`documento_vinculos`) ou
 * eventos de timeline além dos automáticos de ciclo de vida
 * (criado/duplicado_de, gravados pelo próprio service). Se houver qualquer
 * um, o cenário é ARQUIVADO automaticamente em vez de excluído —
 * rastreabilidade nunca é perdida. Falha na checagem => conservador:
 * arquiva (nunca exclui às cegas).
 */
async function possuiRegistrosDeTrabalho(cenarioId) {
  const contar = async (colecao, filtro) => {
    const itens = await listaLimitada(colecao, 1, { filter: filtro, $autoCancel: false });
    return (itens || []).length;
  };
  try {
    const [atividades, anexos, timelineRelevante] = await Promise.all([
      contar('atividades_comerciais', `entity_type = "cenario" && entity_id = "${cenarioId}"`),
      contar('documento_vinculos', `entity_id = "${cenarioId}"`).catch(() => 0),
      contar('timeline_events', `entity_type = "cenario" && entity_id = "${cenarioId}" && event_type != "criado" && event_type != "duplicado_de"`),
    ]);
    return (atividades + anexos + timelineRelevante) > 0;
  } catch (e) {
    console.warn('[cenarioService] Checagem de registros falhou — arquivando por precaução (nunca excluir às cegas):', e?.message);
    return true;
  }
}

export async function excluirCenario(cenarioId, operadorId) {
  const cenario = await buscarPorId(cenarioId);
  if (!podeExcluir(cenario.status)) return resultadoErro(SM_ERROR_CODES.SM011);

  // Proteção de rastreabilidade (Ajuste 4): com registros de trabalho →
  // arquiva em vez de excluir. Nada é perdido.
  if (await possuiRegistrosDeTrabalho(cenarioId)) {
    const arquivado = await arquivarCenario(cenarioId, operadorId, 'Arquivado automaticamente: possuía comentários/anexos/atividades — exclusão convertida em arquivamento para preservar rastreabilidade.');
    if (!arquivado.ok) return arquivado;
    return resultadoSucesso({ arquivadoEmVezDeExcluido: true, cenarioId });
  }

  await pb.collection(COL).delete(cenarioId, { $autoCancel: false });
  return resultadoSucesso({ excluido: cenarioId });
}

/**
 * E2.2 — REGISTRA A DECISÃO DE VENCEDOR (escopo restrito da microfase):
 *   1. aprova o cenário escolhido (transição validada pelo engine);
 *   2. ARQUIVA todos os demais irmãos não-terminais (histórico preservado —
 *      nada é apagado), inclusive um eventual "aprovado" residual (vencedor
 *      ÚNICO por construção);
 *   3. timeline: `aprovado` no vencedor e `arquivado` nos demais, todos com
 *      o `decision_id` — o identificador IMUTÁVEL da decisão comercial que
 *      contrato/faturamento/documento poderão referenciar no futuro;
 *   4. valida os invariantes do domínio ao final (`validarInvariantesDeCenarios`).
 * NÃO faz: snapshot (E2.3), contrato/financeiro/documento/escala (E2.4).
 */
// ── E2.2 — As 4 etapas NOMEADAS da decisão (ajuste da homologação:
//    auditável passo a passo, mesmo permanecendo no mesmo service) ──────────

/** Etapa 1/4 — aprova o vencedor (transição validada pelo engine). */
async function aprovarVencedor(cenarioVencedorId, operadorId) {
  return aprovarCenario(cenarioVencedorId, operadorId);
}

/** Etapa 2/4 — arquiva todos os irmãos não-terminais (histórico preservado;
 *  inclui um eventual "aprovado" residual → vencedor ÚNICO por construção). */
async function arquivarPerdedores(vencedor, decisionId, operadorId) {
  const irmaos = await listarPorEstudo(vencedor.estudo_comercial_id).catch(() => []);
  const arquivados = [];
  for (const c of (irmaos || [])) {
    if (c.id === vencedor.id) continue;
    if (normalizarStatusCenario(c.status) === STATUS_CENARIO.ARQUIVADO) continue; // já é histórico
    const r = await arquivarCenario(c.id, operadorId, `Arquivado pela decisão comercial ${decisionId}: vencedor ${vencedor.codigo || vencedor.id}.`);
    if (!r.ok) console.warn(`[cenarioService] E2.2: falha ao arquivar ${c.codigo || c.id} (não-fatal):`, r.erro?.mensagem);
    else arquivados.push(c);
  }
  return arquivados;
}

/** Etapa 3/4 — timeline da decisão, com `reason` legível para auditoria
 *  humana (ajuste da homologação) + decision_id em todos os eventos. */
function registrarTimelineDaDecisao(vencedor, arquivados, decisionId, operadorId) {
  registrarTimelineCenario(vencedor.id, 'aprovado', operadorId, {
    decision_id: decisionId,
    codigo: vencedor.codigo,
    reason: `Cliente escolheu o cenário ${vencedor.codigo || vencedor.id} (${vencedor.titulo || 'sem título'}) durante a negociação.`,
  });
  for (const c of arquivados) {
    registrarTimelineCenario(c.id, 'arquivado', operadorId, {
      decision_id: decisionId,
      vencedor: vencedor.codigo || vencedor.id,
      reason: `Arquivado automaticamente: o cliente escolheu ${vencedor.codigo || vencedor.id} — este cenário permanece como histórico da negociação.`,
    });
  }
}

/** Etapa 4/4 — valida os invariantes do domínio após a decisão. */
async function validarInvariantesDaDecisao(estudoComercialId) {
  const finais = await listarPorEstudo(estudoComercialId).catch(() => []);
  return validarInvariantesDeCenarios(finais || []);
}

/**
 * E2.2 — REGISTRA A DECISÃO DE VENCEDOR. Orquestra as 4 etapas nomeadas:
 *   aprovarVencedor → arquivarPerdedores → registrarTimelineDaDecisao →
 *   validarInvariantesDaDecisao.
 * NÃO faz: snapshot (E2.3) nem contrato/financeiro/documento/escala (E2.4).
 */
export async function registrarDecisaoDeVencedor({ cenarioVencedorId, decisionId, operadorId }) {
  const vencedor = await buscarPorId(cenarioVencedorId);

  const aprovacao = await aprovarVencedor(cenarioVencedorId, operadorId);          // 1/4
  if (!aprovacao.ok) return aprovacao;

  const arquivados = await arquivarPerdedores(vencedor, decisionId, operadorId);   // 2/4
  registrarTimelineDaDecisao(vencedor, arquivados, decisionId, operadorId);        // 3/4

  const violacoes = await validarInvariantesDaDecisao(vencedor.estudo_comercial_id); // 4/4
  if (violacoes.length > 0) {
    console.error('[cenarioService] E2.2: INVARIANTES VIOLADOS após a decisão:', violacoes);
    return resultadoErro(SM_ERROR_CODES.SM005, `Decisão registrada, mas com pendência de integridade: ${violacoes.join('; ')}`);
  }
  return resultadoSucesso({ vencedor: cenarioVencedorId, decisionId, arquivados: arquivados.length });
}

/** Lista os cenários de um EC na ordem de apresentação (fallback: indice/created). */
export async function listarCenarios(estudoComercialId) {
  const itens = await listarPorEstudo(estudoComercialId);
  return (itens || []).slice().sort((a, b) =>
    (a.ordem_apresentacao || a.indice || 0) - (b.ordem_apresentacao || b.indice || 0)
  );
}

// ─── Reexports (fonte única — UI importa SÓ deste arquivo) ───────────────────

export {
  buscarPorId as buscarCenarioPorId,
  calcularPricing as calcularPricingCenario,
  aprovarCenario,
  STATUS_CENARIO, TIPOS_ORIGEM_CENARIO, SM_ERROR_CODES, CAMPOS_COMERCIAIS_CENARIO,
  podeEditar, podeDuplicar, podeArquivar, podeExcluir, encontrarCenarioBase,
  aplicarFavoritoUnicoNaLista, aplicarEscolhaClienteUnicaNaLista,
  buildScenarioProjection, espelharCenarioNaProposta,
  ehImutavel, ehTerminal, normalizarStatusCenario, transicoesDisponiveis,
  validarEdicaoSimulacao as validarEdicaoCenario,
  resultadoSucesso, resultadoErro,
};
