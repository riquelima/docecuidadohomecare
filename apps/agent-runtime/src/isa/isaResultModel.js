// isaResultModel.js — Missao 026 (Response Integrity + Business Outcome
// Semantics), PD-56/PD-57, enunciado secao 2 (RESULT MODEL).
//
// "Transporte nao e resultado de negocio" (enunciado, PRINCIPIO). Este
// modulo e a UNICA fonte de verdade para separar quatro camadas de um
// resultado de invocacao (tool direta OU step de workflow — ambos usam o
// MESMO `{ok, dados, erro}` produzido, em ultima instancia, por
// `executarAcaoDeAgente`, `agent-os-core/salutisAgentAdapter.js`):
//
//   TRANSPORTE — a chamada tecnica terminou sem erro de infraestrutura?
//     Fonte: `resultado.ok` + `resultado.erro.nome`
//     (TimeoutError/PolicyDenyError/PermissaoNegadaError/generico) — os
//     MESMOS valores que `salutisAgentAdapter.js` e
//     `isaWorkflowEngine.js::ERROS_PERMANENTES` ja usam. Nenhum estado
//     novo e inventado aqui — so uma leitura classificatoria do que ja
//     existe.
//   EXECUCAO — o roteamento/decisao chegou a TENTAR chamar uma tool?
//     Fonte: `isaOrchestration.js::STATUS_INVOCACAO` (Missao 020) — usado
//     tal como esta, nunca redefinido neste modulo (import direto de quem
//     precisar, ver `isaResponse.js`).
//   DOMINIO — a logica de NEGOCIO da propria tool teve sucesso?
//     Fonte: o `{ok, estado}` que ICRM/ICON/IPAD ja devolvem (Missoes
//     015-019, `ESTADOS_ICRM`/`ESTADOS_ICON`/`ESTADOS_IPAD`, confirmado
//     por leitura direta do discovery desta missao) — `classificarDominio`
//     apenas MAPEIA os valores de `estado` ja existentes para um pequeno
//     conjunto de baldes (`DOMAIN_STATUS`). Ferramentas da convencao mais
//     antiga (IESC/IOPS, Missoes 004-009/018) nao devolvem `ok`/`estado`
//     nenhum — tratadas como sucesso de dominio (unico sinal disponivel: a
//     chamada nao lancou e devolveu dado), exatamente o comportamento ja
//     em producao antes desta missao (nenhuma regressao para essas duas
//     tools).
//   NEGOCIO (BUSINESS_OUTCOME) — a classificacao UNICA, de mais alto
//     nivel, que a resposta ao usuario final deve refletir (enunciado
//     secao 3). Combina as tres camadas acima.
//
// "Nao invente semantica nova se o codigo real ja possuir estados
// equivalentes" (enunciado, MODO): todo enum abaixo e um SUBCONJUNTO ou
// uma RENOMEACAO de algo ja discovered nesta missao — nunca um estado sem
// lastro em codigo real. Nenhuma logica de roteamento/execucao/negocio
// mora aqui — apenas classificacao PURA de um resultado ja produzido.

export const TRANSPORT_STATUS = Object.freeze({
  OK: 'TRANSPORT_OK',
  TIMEOUT: 'TRANSPORT_TIMEOUT',
  // Negado ANTES da tool rodar (PolicyDenyError/PermissaoNegadaError) —
  // distinto de uma negacao de DOMINIO (ex.: ICON ACESSO_NEGADO), que so
  // existe quando a tool efetivamente rodou.
  DENIED: 'TRANSPORT_DENIED',
  FAILED: 'TRANSPORT_FAILED',
});

export const DOMAIN_STATUS = Object.freeze({
  SUCCESS: 'DOMAIN_SUCCESS',
  NOT_FOUND: 'NOT_FOUND',
  DENIED: 'DOMAIN_DENIED',
  AMBIGUOUS: 'DOMAIN_AMBIGUOUS',
  FAILED: 'DOMAIN_FAILURE',
});

export const BUSINESS_OUTCOME = Object.freeze({
  SUCCESS: 'SUCCESS',
  PARTIAL: 'PARTIAL',
  NOT_FOUND: 'NOT_FOUND',
  DENIED: 'DENIED',
  AMBIGUOUS: 'AMBIGUOUS',
  PENDING: 'PENDING',
  FAILED: 'FAILED',
  TIMEOUT: 'TIMEOUT',
});

const NOMES_ERRO_TIMEOUT = Object.freeze(['TimeoutError']);
const NOMES_ERRO_TRANSPORTE_NEGADO = Object.freeze(['PolicyDenyError', 'PermissaoNegadaError']);

/**
 * Classifica a camada de TRANSPORTE de um resultado de invocacao
 * (`{ok, erro}` — o mesmo envelope de `executarAcaoDeAgente` e de
 * `step.result`/`step.error` em `isaWorkflowEngine.js`).
 */
export function classificarTransporte(resultado) {
  if (!resultado) return TRANSPORT_STATUS.FAILED;
  if (resultado.ok) return TRANSPORT_STATUS.OK;
  const nomeErro = resultado.erro?.nome;
  if (NOMES_ERRO_TIMEOUT.includes(nomeErro)) return TRANSPORT_STATUS.TIMEOUT;
  if (NOMES_ERRO_TRANSPORTE_NEGADO.includes(nomeErro)) return TRANSPORT_STATUS.DENIED;
  return TRANSPORT_STATUS.FAILED;
}

// Vocabulario `estado` JA EXISTENTE (discovery desta missao, leitura
// direta de icrmAgent.js/iconAgent.js/ipadAgent.js) — apenas agrupado em
// baldes de DOMAIN_STATUS. Estados informacionais que nao aparecem aqui
// (SEM_DOCUMENTO_VIVO, SEM_PENDENCIAS/PENDENCIAS_ENCONTRADAS,
// SEM_VINCULOS/VINCULOS_ENCONTRADOS, SEM_HISTORICO/HISTORICO_ENCONTRADO)
// sao respostas de negocio VALIDAS, nao falhas — caem no branch "default"
// abaixo e sao resolvidas por `dados.ok` (que e sempre `true` para todas
// elas, confirmado por leitura direta).
const ESTADOS_DOMINIO_SUCESSO = Object.freeze(['OK']);
const ESTADOS_DOMINIO_NAO_ENCONTRADO = Object.freeze(['NAO_ENCONTRADO']);
const ESTADOS_DOMINIO_NEGADO = Object.freeze(['ACESSO_NEGADO', 'IDENTIDADE_OBRIGATORIA']);
const ESTADOS_DOMINIO_AMBIGUO = Object.freeze(['AMBIGUO']);
const ESTADOS_DOMINIO_FALHA = Object.freeze(['CRITERIO_AUSENTE', 'TIPO_ENTIDADE_INVALIDO', 'ERRO']);

/**
 * Classifica a camada de DOMINIO de um resultado de invocacao — olha
 * `resultado.dados.estado`/`resultado.dados.ok` (convencao ICRM/ICON/
 * IPAD, Missoes 015-019) quando presentes; tools da convencao antiga (sem
 * `estado`, ex. IESC/IOPS) sao tratadas como DOMAIN_SUCCESS — mesmo
 * comportamento ja em producao antes desta missao (nao ha regressao).
 * Devolve `null` quando nao ha `dados` (nao houve resultado de dominio
 * para classificar — a invocacao nem chegou la, ex. pendencia/ambiguidade
 * de EXECUCAO).
 */
export function classificarDominio(resultado) {
  const dados = resultado?.dados;
  if (dados === undefined || dados === null) return null;
  const estado = dados.estado;
  if (estado === undefined) return DOMAIN_STATUS.SUCCESS;
  if (ESTADOS_DOMINIO_SUCESSO.includes(estado)) return DOMAIN_STATUS.SUCCESS;
  if (ESTADOS_DOMINIO_NAO_ENCONTRADO.includes(estado)) return DOMAIN_STATUS.NOT_FOUND;
  if (ESTADOS_DOMINIO_NEGADO.includes(estado)) return DOMAIN_STATUS.DENIED;
  if (ESTADOS_DOMINIO_AMBIGUO.includes(estado)) return DOMAIN_STATUS.AMBIGUOUS;
  if (ESTADOS_DOMINIO_FALHA.includes(estado)) return DOMAIN_STATUS.FAILED;
  // Estado informacional desconhecido/futuro — nao mascara nem inventa
  // falha: usa `dados.ok` como desempate final (enunciado: "nao mascarar
  // estados").
  return dados.ok === false ? DOMAIN_STATUS.FAILED : DOMAIN_STATUS.SUCCESS;
}

/**
 * Classificacao de NEGOCIO de UM resultado de invocacao (combina
 * transporte + dominio, enunciado secao 3). Usada por `isaResponse.js`
 * (DIRECT_TOOL) e `isaWorkflowEngine.js`/`isaResponse.js` (WORKFLOW) para
 * decidir o balde correto — a UNICA logica de classificacao de negocio de
 * toda a fundacao ISA.
 */
export function classificarNegocio(resultado) {
  const transporte = classificarTransporte(resultado);
  if (transporte === TRANSPORT_STATUS.TIMEOUT) return BUSINESS_OUTCOME.TIMEOUT;
  if (transporte === TRANSPORT_STATUS.DENIED) return BUSINESS_OUTCOME.DENIED;
  if (transporte !== TRANSPORT_STATUS.OK) return BUSINESS_OUTCOME.FAILED;
  const dominio = classificarDominio(resultado);
  if (dominio === null) return BUSINESS_OUTCOME.FAILED; // transporte ok mas sem nenhum dado — falha tecnica
  switch (dominio) {
    case DOMAIN_STATUS.SUCCESS: return BUSINESS_OUTCOME.SUCCESS;
    case DOMAIN_STATUS.NOT_FOUND: return BUSINESS_OUTCOME.NOT_FOUND;
    case DOMAIN_STATUS.DENIED: return BUSINESS_OUTCOME.DENIED;
    case DOMAIN_STATUS.AMBIGUOUS: return BUSINESS_OUTCOME.AMBIGUOUS;
    default: return BUSINESS_OUTCOME.FAILED;
  }
}

/**
 * Agrega uma lista de BUSINESS_OUTCOME (ex.: os steps de um workflow, ou
 * os filhos de um fan-out) num UNICO desfecho de negocio (enunciado secao
 * 4 — "a resposta nao deve considerar apenas transport ok"). Lista vazia
 * (fan-out com zero itens) e SUCCESS — nao ha nada ausente/negado a
 * reportar (mesma semantica ja validada em
 * `isaWorkflowExamples.e2e.test.js`: "zero lacunas identificadas ...
 * workflow COMPLETED").
 */
export function agregarBusinessOutcome(outcomes) {
  if (!outcomes || outcomes.length === 0) return BUSINESS_OUTCOME.SUCCESS;
  const unicos = new Set(outcomes);
  if (unicos.size === 1) return outcomes[0];
  if (outcomes.includes(BUSINESS_OUTCOME.SUCCESS)) return BUSINESS_OUTCOME.PARTIAL;
  // Nenhum sucesso — mistura de desfechos negativos diferentes. Prioridade
  // fixa e deterministica (nunca escolhida "arbitrariamente"): DENIED >
  // TIMEOUT > NOT_FOUND > AMBIGUOUS > PENDING > FAILED.
  if (outcomes.includes(BUSINESS_OUTCOME.DENIED)) return BUSINESS_OUTCOME.DENIED;
  if (outcomes.includes(BUSINESS_OUTCOME.TIMEOUT)) return BUSINESS_OUTCOME.TIMEOUT;
  if (outcomes.includes(BUSINESS_OUTCOME.NOT_FOUND)) return BUSINESS_OUTCOME.NOT_FOUND;
  if (outcomes.includes(BUSINESS_OUTCOME.AMBIGUOUS)) return BUSINESS_OUTCOME.AMBIGUOUS;
  if (outcomes.includes(BUSINESS_OUTCOME.PENDING)) return BUSINESS_OUTCOME.PENDING;
  return BUSINESS_OUTCOME.FAILED;
}

// construirMensagemNegocioConfirmacao — Missao 040 (Rich Business
// Response, master prompt secao 6). Ate esta missao, um item CONFIRMADO
// (BUSINESS_OUTCOME.SUCCESS) nunca carregava nenhuma frase de negocio —
// so `respostaPrecondicaoNegocio` (isaCore.js, Missao "035 - Correcao
// Final") tinha esse tratamento, e so para o caminho NEGATIVO
// (NOT_FOUND/AMBIGUOUS/UNAUTHORIZED/TECHNICAL_ERROR/PRECONDITION_FAILED).
// Esta funcao fecha a metade que faltava, com a MESMA disciplina: tabela
// FECHADA por formato de `dados` ja conhecido e testado (nunca por
// heuristica de dominio/agente, que poderia colidir entre tools futuras
// com o mesmo dominio mas formatos diferentes) — reconhece SOMENTE os
// dois formatos reais e comprovados em piloto (`resumirProposta`/
// `resumirContrato`, icrmAgent.js/iconAgent.js). Formato desconhecido =>
// `null` (o chamador mantem o comportamento anterior a esta missao, sem
// `mensagemNegocio` — nunca um texto generico inventado).
// formatarDataBr — Missao ISA-055, Frente K. Converte uma data ISO
// ('AAAA-MM-DD', o unico formato usado pelos campos vigencia_inicio/
// vigencia_fim no schema do PocketBase — migration 056) para o formato
// brasileiro pedido pelo mandato ('DD/MM/AAAA'). Puramente sintatico
// (nenhum calculo de fuso horario/Date — evita o classico bug de
// off-by-one-dia ao converter uma data 'so dia' via `new Date(iso)`,
// que interpreta como UTC meia-noite e pode exibir o dia anterior em
// fusos negativos). Entrada ausente/invalida => `null` (NUNCA uma data
// inventada ou um "Invalid Date" vazando para o usuario).
function formatarDataBr(dataIso) {
  if (typeof dataIso !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso);
  if (!m) return null;
  const [, ano, mes, dia] = m;
  return `${dia}/${mes}/${ano}`;
}

export function construirMensagemNegocioConfirmacao(dados) {
  if (!dados || typeof dados !== 'object') return null;

  // Formato "proposta" (icrmAgent.js::resumirProposta) — chave de
  // deteccao: `numeroProposta` e `status` sao exclusivos desse formato
  // entre os dois reconhecidos aqui.
  if ('numeroProposta' in dados && 'status' in dados) {
    const rotulo = dados.numeroProposta || dados.id;
    let msg = `Encontrei a proposta ${rotulo}, que está com status ${dados.status}.`;
    if (dados.contratoId) {
      msg += ` Ela está vinculada ao contrato ${dados.contratoId}.`;
    }
    return msg;
  }

  // Formato "vigencia de contrato" (iconAgent.js::consultarVigencia) —
  // Missao ISA-055, Frente K (Contratos). Chave de deteccao: `vigente`
  // (booleano) e exclusiva deste formato — verificada ANTES do formato
  // "contrato"/resumirContrato logo abaixo porque, apos esta missao
  // adicionar `numero`/`status` ao retorno real de `consultarVigencia`
  // (necessarios para a propria verbalizacao), o retorno passou TAMBEM a
  // satisfazer 'numero' in dados && 'vigenciaFim' in dados — sem checar
  // `vigente` primeiro, o formato errado (resumirContrato) venceria por
  // ordem de codigo. Nem proposta, nem resumirContrato (que NUNCA tem a
  // chave `vigente` nem `contratoId` — tem `id`), nem atualizacao de
  // lead têm essa chave. ACHADO REAL fechado por esta missao (ISA-054,
  // Frente H): antes, perguntar "esse contrato esta vigente?" SEMPRE
  // caia no fallback generico "N acao(oes) confirmada(s)"
  // (`channelResponse.js`), independente do valor real de `vigente` —
  // um usuario podia ler isso como confirmacao de vigencia mesmo quando
  // o contrato estava suspenso/encerrado/fora do periodo. Datas vem
  // SEMPRE de `dados.vigenciaInicio`/`vigenciaFim` (nunca inventadas —
  // ausentes => omitidas da frase, nunca substituidas por um valor
  // fabricado) e sao reformatadas de ISO ('AAAA-MM-DD') para o formato
  // brasileiro pedido pelo mandato ('DD/MM/AAAA') por `formatarDataBr`.
  if ('vigente' in dados && 'contratoId' in dados) {
    const rotulo = dados.numero || dados.contratoId;
    const fimBr = formatarDataBr(dados.vigenciaFim);
    const inicioBr = formatarDataBr(dados.vigenciaInicio);
    if (dados.vigente === true) {
      return fimBr
        ? `O contrato ${rotulo} está vigente até ${fimBr}.`
        : `O contrato ${rotulo} está vigente.`;
    }
    if (dados.vigente === false) {
      // Motivo real, quando disponivel (nunca inventado): status
      // diferente de 'vigente' explica por si só; status=='vigente' mas
      // fora do periodo de datas usa as datas reais como motivo.
      if (dados.status && dados.status !== 'vigente') {
        return `O contrato ${rotulo} não está vigente no momento (status: ${dados.status}).`;
      }
      if (inicioBr || fimBr) {
        const periodo = [inicioBr, fimBr].filter(Boolean).join(' a ');
        return `O contrato ${rotulo} não está vigente no momento (fora do período de vigência: ${periodo}).`;
      }
      return `O contrato ${rotulo} não está vigente no momento.`;
    }
    // `vigente` presente mas nem true/false (nunca deveria ocorrer com o
    // formato real de consultarVigencia) — cai para o comportamento
    // anterior a esta missao (sem mensagemNegocio), nunca uma frase
    // inventada para um estado desconhecido.
    return null;
  }

  // Formato "contrato" (iconAgent.js::resumirContrato) — chave de
  // deteccao: `numero`+`vigenciaFim` juntos (evita colidir com qualquer
  // formato futuro que tenha só um dos dois).
  if ('numero' in dados && 'vigenciaFim' in dados) {
    const rotulo = dados.numero || dados.id;
    let msg = `Encontrei o contrato ${rotulo}, atualmente ${dados.status}.`;
    if (dados.vigenciaFim) {
      msg += ` Vigência até ${dados.vigenciaFim}.`;
    }
    return msg;
  }

  // Formato "status de entidade" (ICRM.consultarStatusLead /
  // ICON.consultarEstado / IPAD.consultarStatusPaciente) — Missao
  // ISA-055, Frente L (Resposta/UX conversacional — semantica correta).
  // ACHADO REAL (reproduzido ao vivo nesta missao, teste de concorrencia
  // da Frente H): perguntar "qual o status do paciente?" caia no
  // fallback generico "N acao(oes) confirmada(s)" — estes 3 formatos
  // NUNCA foram reconhecidos por esta tabela, apesar de serem consultas
  // de UM FATO SO (status), a resposta mais simples e mais frequente que
  // a ISA pode dar. Cada tool devolve SOMENTE `{<entidadeId>, status}`
  // (alem de `ok`/`estado`, que sao camada de transporte/dominio, nunca
  // chegam a `dados` aqui — ver `classificarDominio` acima). Tres
  // branches SEPARADOS (nunca um so "status in dados" generico, que
  // colidiria com qualquer formato FUTURO que tambem tenha campo
  // `status` com outro significado) — cada um exige a chave de ID
  // EXCLUSIVA daquela entidade. `leadId` nunca colide com o formato
  // "lead" acima (que usa a chave aninhada `lead`, nao `leadId`).
  // `contratoId`+`status` tambem aparece no formato "vigencia" acima —
  // por isso este branch fica DEPOIS daquele, que sempre retorna primeiro
  // quando `vigente` esta presente (nunca cai aqui por engano).
  //
  // POSICAO DELIBERADA (DEPOIS de "contrato"/resumirContrato, NAO antes)
  // — ACHADO REAL descoberto pela propria suite de regressao ao rodar
  // esta correcao: `resumirContrato` (acima) SEMPRE inclui `pacienteId`
  // (campo real `c.paciente_id`) junto de `status` — ou seja,
  // `pacienteId`+`status` NAO e exclusivo de `consultarStatusPaciente`
  // como o paragrafo anterior presumia na 1a versao desta correcao. Um
  // `dados` de resumirContrato so e distinguido corretamente porque o
  // branch "contrato" (que exige `numero`+`vigenciaFim`, sempre
  // presentes em resumirContrato) roda ANTES e retorna primeiro — nunca
  // mover este bloco para antes daquele.
  if ('leadId' in dados && 'status' in dados) {
    return `O status do lead ${dados.leadId} é ${dados.status}.`;
  }

  if ('pacienteId' in dados && 'status' in dados) {
    return `O status do paciente ${dados.pacienteId} é ${dados.status}.`;
  }

  if ('contratoId' in dados && 'status' in dados) {
    return `O status do contrato ${dados.contratoId} é ${dados.status}.`;
  }

  // Formato "atualizacao de observacao de lead"
  // (icrmAgent.js::atualizarObservacoesLead) — Missao 045 (ISA
  // Conversational Write Enablement), Frente G (RICH BUSINESS RESPONSE).
  // Chave de deteccao: `lead` (objeto aninhado, `resumirLead` —
  // icrmAgent.js) junto com `observacoesAtual` sao exclusivos deste
  // formato entre os tres reconhecidos aqui — nunca colidem com
  // proposta/contrato acima, que sao objetos PLANOS (sem chave `lead`
  // aninhada). Generaliza pelo FORMATO real que
  // `icrmAgent.js::atualizarObservacoesLead` ja devolve (nao pela
  // fixture do piloto ISA-PILOT-TEST-001) — qualquer lead atualizado por
  // esta tool produz a mesma frase, com o rotulo do lead realmente
  // resolvido. `rotulo` prioriza `lead.codigo` (identificador de negocio
  // legivel, o mesmo que o usuario usa na propria mensagem, ex.
  // "ISA-PILOT-TEST-001") e cai para `lead.id` somente se `codigo`
  // estiver ausente — MESMA disciplina de fallback ja usada acima para
  // proposta/contrato (`numeroProposta || id`, `numero || id`), nunca um
  // campo novo de exposicao. Nao expoe `observacoesAtual`/
  // `observacoesAnterior` (conteudo livre, potencialmente longo, e sem
  // relevancia para confirmar o resultado de negocio) nem
  // `nivelAcesso`/`correlationId`/`agentId`/`tool`/payload bruto — nenhum
  // desses chega a esta funcao (`dados` e so o retorno de dominio da
  // tool, nunca o envelope de transporte), mas a frase e montada de forma
  // deliberadamente minima mesmo assim, pelo mesmo principio de nao
  // superexpor.
  if ('lead' in dados && 'observacoesAtual' in dados) {
    const rotulo = (dados.lead && (dados.lead.codigo || dados.lead.id)) || dados.leadId;
    return `Atualizei a observação do lead ${rotulo} com sucesso.`;
  }

  // Formatos "resumo de entidade" (ICON.consultarContrato /
  // ICRM.consultarLead / IPAD.consultarPaciente) — Missao ISA-055, Frente
  // L. ACHADO REAL (reproduzido ao vivo): a tool MAIS BASICA e mais
  // comum de cada dominio — "me fale sobre esse contrato/lead/paciente"
  // — devolve a entidade ANINHADA sob uma chave nomeada (`contrato`/
  // `lead`/`paciente`), nunca um objeto plano — shape nunca reconhecido
  // por esta tabela ate esta missao, caindo sempre no fallback generico
  // "N acao(oes) confirmada(s)", mesmo sendo a pergunta mais frequente
  // que um usuario faz. Cada branch checa o objeto aninhado (nunca um
  // dump: so os campos ja NAO-SENSIVEIS que `resumirContrato`/
  // `resumirLead`/`resumirPaciente` ja expõem, ver esses helpers em
  // iconAgent.js/icrmAgent.js/ipadAgent.js — nenhum campo novo).
  //
  // ORDEM: o branch "lead" fica DEPOIS do branch de atualizacao de
  // observacao acima (que TAMBEM tem a chave `lead`, mas sempre junto de
  // `observacoesAtual`) — um `dados` de atualizacao de observacao
  // sempre retorna primeiro, nunca cai aqui por engano.
  if ('contrato' in dados && dados.contrato && typeof dados.contrato === 'object') {
    const c = dados.contrato;
    const rotulo = c.numero || c.id;
    return c.status ? `O contrato ${rotulo} está atualmente ${c.status}.` : `Encontrei o contrato ${rotulo}.`;
  }

  if ('lead' in dados && dados.lead && typeof dados.lead === 'object') {
    const l = dados.lead;
    const rotulo = l.codigo || l.id;
    return l.status ? `O lead ${rotulo}${l.nome ? ` (${l.nome})` : ''} está com status ${l.status}.` : `Encontrei o lead ${rotulo}.`;
  }

  if ('paciente' in dados && dados.paciente && typeof dados.paciente === 'object') {
    const p = dados.paciente;
    return p.status ? `O paciente ${p.nome || p.id} está com status ${p.status}.` : `Encontrei o paciente ${p.nome || p.id}.`;
  }


  return null;
}

// Missao ISA-055, Frente N (Observabilidade — persistencia suficiente
// para reconstrucao). MOVIDO de `channel/channelResponse.js` para ESTE
// modulo (raiz, zero imports — ver cabecalho do arquivo) pelo MESMO
// motivo que toda a logica de classificacao fechada ja mora aqui: e a
// UNICA funcao que decide quais campos de um item de
// erros/pendencias/negados/ambiguidades/naoEncontrados sao SEGUROS de
// expor fora da fronteira interna (nunca `dados` bruto, nunca `erro`
// tecnico completo, nunca `candidatos`) — e agora precisa ser chamada de
// DOIS lugares: `channelResponse.js` (fronteira do CANAL, ja existia
// desde a Missao 036) e `isaCore.js` (fronteira da AUDITORIA persistente,
// NOVO nesta frente). `isaCore.js` ja importa este modulo
// (`BUSINESS_OUTCOME`) mas NUNCA poderia importar de
// `channel/channelResponse.js` sem criar um import CIRCULAR
// (`channelResponse.js` ja importa `ESTADOS_PROCESSAMENTO` de
// `isaCore.js`) — mover a funcao para este modulo-folha (sem nenhum
// import propio) resolve isso sem duplicar a logica em dois lugares.
// Comportamento IDENTICO ao anterior, byte-a-byte — apenas o arquivo que
// a hospeda mudou; `channelResponse.js` passa a IMPORTAR esta funcao em
// vez de definir a sua propria copia.
//
// ACHADO REAL (Frente N): a auditoria persistida (`isaAudit.js` ->
// `agent_audit`, consultavel via `traceQuery.js::obterTraceCompleto`)
// SEMPRE resumiu erros/pendencias/negados/ambiguidades por CONTAGEM
// apenas (`resposta.pendencias.length`, etc. — ver `isaCore.js`) — o
// mesmo `failureCode`/`operation`/`motivo` que a Missao ISA-055 Frente M
// acabou de expor na resposta AO VIVO do canal nunca chegava ao registro
// DURAVEL. Isso significa que investigar um incidente DEPOIS da resposta
// (o proposito declarado de `traceQuery.js`, Missao 031) nunca conseguia
// reconstruir POR QUE uma solicitacao falhou — so QUANTOS itens
// falharam. `isaCore.js` agora reusa esta MESMA funcao para preencher
// `falhasDetalhe` (isaAudit.js, campo novo/aditivo) com exatamente os
// mesmos campos seguros ja expostos ao canal — nunca um dado novo,
// nunca menos seguro do que o que ja e publico na resposta HTTP/WhatsApp
// de qualquer forma.
export function extrairCamposSeguros(item) {
  if (!item) return {};
  const seguro = {};
  const motivo = (item.motivo !== undefined && item.motivo !== null)
    ? item.motivo
    : (item.dados && item.dados.motivo !== undefined && item.dados.motivo !== null ? item.dados.motivo : undefined);
  if (motivo !== undefined && motivo !== null) seguro.motivo = motivo;
  if (item.mensagemNegocio !== undefined && item.mensagemNegocio !== null) seguro.mensagemNegocio = item.mensagemNegocio;
  if (item.workflowCandidate !== undefined && item.workflowCandidate !== null) seguro.workflowCandidate = item.workflowCandidate;
  if (item.status !== undefined && item.status !== null && item.status !== 'OK') {
    seguro.failureCode = item.status;
  }
  if (item.intent !== undefined && item.intent !== null && item.intent !== 'DESCONHECIDA') {
    seguro.operation = item.intent;
  }
  return seguro;
}

// extrairErroPublico — ISA-058, Frente A (Error Boundary / Channel
// Response). ACHADO REAL da ISA-057 (Secao 15, item 4): ate esta missao,
// `channelResponse.js::consolidarRespostaCanal` incluia o campo bruto
// `erro` (o `{nome, mensagem[, detalhe|camposFaltando]}` produzido por
// `salutisAgentAdapter.js`/`isaOrchestration.js`/`isaWorkflowEngine.js`/
// `isaCore.js`) INTEIRO e SEM SANITIZACAO no balde `errors[]` e em
// `response.erro` — ao contrario dos outros baldes (`negados`/
// `pendencias`/`naoEncontrados`/`ambiguidades`), que ja passavam
// exclusivamente por `extrairCamposSeguros` (acima).
//
// Investigacao empirica (nunca suposicao) do "contrato atual" de `erro`
// antes de decidir o que sanitizar (mandato explicito desta frente: "nao
// simplesmente apagar todo campo erro"): `erro.mensagem` e SEMPRE
// composta pelo proprio codigo ISA em 8 dos 9 pontos de criacao
// (`TimeoutError`/`salutisAgentAdapter.js`, `PolicyDenyError`/
// `PermissaoNegadaError`/`policyLayer.js`/`permissionModel.js`,
// `IngressValidationError`/`isaIngress.js`, e os literais
// `WorkflowIndisponivel`/`WorkflowNaoEncontrado`/`DependenciaFalhou`/
// `FanOutFalhouTotalmente`/`WorkflowFalhou` de `isaResponse.js`/
// `isaWorkflowEngine.js`) — mensagens seguras, sem texto de excecao de
// terceiros. EXCECAO REAL, tambem descoberta por leitura direta: os dois
// catches de "erro inesperado" (`isaOrchestration.js::invocarAgentes`,
// `isaWorkflowEngine.js::executarChamadaComRetry`) usam
// `nome: erroInesperado?.name || 'Error'` + `mensagem: erroInesperado?.
// message` para QUALQUER excecao nao prevista (rede/driver do
// PocketBase, bug de programacao, etc.) — e um terceiro ponto
// (`isaWorkflowEngine.js::executarStepFanOut`) reusa o NOME
// 'EntradaInvalidaError' tanto para uma excecao de validacao propria
// quanto para qualquer excecao nao prevista lancada por
// `fanOut.selecionarItens` (funcao especifica de cada workflow) — o mesmo
// nome cobre os dois casos, entao nao e possivel confiar na mensagem so
// pelo nome. Por isso a lista abaixo e FECHADA e conservadora: inclui
// somente os nomes cuja mensagem e comprovadamente SEMPRE autoral, nunca
// o fallback generico 'Error' nem o 'EntradaInvalidaError' ambiguo.
//
// `nome`/`failureCode`-like continua exposto SEMPRE (mesmo para um erro
// nao confiavel) — e so classificacao, nunca o texto livre da excecao.
// A auditoria INTERNA (`isaAudit.js`/`isaCore.js::falhasDetalhe`) nunca
// passa por esta funcao — continua recebendo o `erro` bruto original,
// exatamente como antes (diagnostico completo permanece disponivel
// internamente para investigacao de incidente).
const NOMES_ERRO_MENSAGEM_AUTORAL = Object.freeze([
  'TimeoutError',
  'PolicyDenyError',
  'PermissaoNegadaError',
  'IngressValidationError',
  'WorkflowIndisponivel',
  'WorkflowNaoEncontrado',
  'DependenciaFalhou',
  'FanOutFalhouTotalmente',
  'WorkflowFalhou',
]);

const MENSAGEM_ERRO_PUBLICA_GENERICA = 'falha tecnica ao processar a solicitacao';

/**
 * Sanitiza um objeto `erro` bruto (`{nome, mensagem[, detalhe|
 * camposFaltando]}`) para exposicao no BOUNDARY PUBLICO (resposta de
 * canal/HTTP) — nunca para uso interno/auditoria, que deve continuar
 * recebendo o `erro` original sem esta funcao.
 *
 * Preserva: `nome` (classificacao, mesmo espirito de `failureCode`) e
 * `camposFaltando` (lista de NOMES de campo ausentes — informacao de
 * validacao util ao consumidor, nunca um valor sensivel). Sanitiza:
 * `mensagem` — substituida por um texto generico seguro quando `nome`
 * nao esta na lista fechada de nomes cuja mensagem e comprovadamente
 * autoral (ver comentario acima). Remove sempre: `detalhe` (objeto
 * arbitrario definido em outro modulo, sem lista de campos permitidos —
 * nunca repassado inteiro ao boundary publico).
 */
export function extrairErroPublico(erro) {
  if (!erro || typeof erro !== 'object') return null;
  const nome = typeof erro.nome === 'string' && erro.nome ? erro.nome : 'ERRO_INTERNO';
  const mensagemAutoral = NOMES_ERRO_MENSAGEM_AUTORAL.includes(nome) && typeof erro.mensagem === 'string';
  const publico = { nome, mensagem: mensagemAutoral ? erro.mensagem : MENSAGEM_ERRO_PUBLICA_GENERICA };
  if (Array.isArray(erro.camposFaltando) && erro.camposFaltando.length > 0) {
    publico.camposFaltando = erro.camposFaltando;
  }
  return Object.freeze(publico);
}
