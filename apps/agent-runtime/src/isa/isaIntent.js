// isaIntent.js — Missao 011 (ISA Foundation), etapa 3/8: INTENT.
//
// Classificacao de intencao puramente lexical (nenhum LLM, enunciado
// secao 4: "Nao precisa utilizar LLM nesta fase") e GENERICA — o
// classificador NAO conhece nenhuma regra de negocio de nenhum dominio
// (enunciado: "Nao implementar regras de negocio dentro do
// classificador"). Ele so decide "que TIPO de acao isto parece ser"
// (consultar, criar, ...) — nunca "o que fazer com ela", que e sempre
// responsabilidade do agente de dominio depois do roteamento.
//
// Estrutura extensivel por desenho: `CATALOGO_INTENCOES` e um array de
// `{ intent, palavrasChave }` — adicionar uma nova intencao (ou uma nova
// palavra-chave a uma existente) e uma alteracao de dado, nunca de logica.
// Primeira correspondencia por ordem do catalogo vence (nao ha
// "confianca" ponderada nesta fundacao — fila para uma futura missao que
// justifique a complexidade adicional).
export const INTENCOES = Object.freeze({
  CONSULTAR: 'CONSULTAR',
  CRIAR: 'CRIAR',
  ALTERAR: 'ALTERAR',
  CANCELAR: 'CANCELAR',
  // Missao ISA-055, Frente D (Escrita nao pode virar leitura) — duas
  // intencoes de escrita que nao tinham NENHUMA palavra-chave em nenhum
  // catalogo (nem sequer o infinitivo): mensagens como "exclua o
  // cadastro" ou "reabra o contrato" classificavam DESCONHECIDA, o que
  // ISENTA a mensagem do filtro de intent em
  // `isaToolSelection.js::selecionarToolPorCapability` (DESCONHECIDA e
  // tratada como "sinal insuficiente para filtrar", de proposito, para
  // nao penalizar mensagens terse sem verbo) — na pratica, uma tool de
  // LEITURA era escolhida em silencio para um pedido de EXCLUSAO/REABERTURA
  // nunca implementado. Nenhum agente ganha uma tool nova aqui — o efeito
  // desejado e exatamente cair em TOOL_NAO_IMPLEMENTADO (nenhuma tool
  // declara este intent) em vez de DESCONHECIDA (sem filtro nenhum).
  EXCLUIR: 'EXCLUIR',
  REABRIR: 'REABRIR',
  GERAR: 'GERAR',
  ENVIAR: 'ENVIAR',
  PAGAR: 'PAGAR',
  APROVAR: 'APROVAR',
  ANALISAR: 'ANALISAR',
  EXECUTAR: 'EXECUTAR',
  INFORMAR: 'INFORMAR',
  DESCONHECIDA: 'DESCONHECIDA',
});

export const CATALOGO_INTENCOES = Object.freeze([
  // Missao ISA-055, Frente D — mesma disciplina/achado ja documentado
  // para ALTERAR (Missao 045) e ANALISAR (Missao 050B) abaixo: o
  // catalogo so tinha o INFINITIVO ('cancelar'), nunca as formas
  // conjugadas/imperativas reais de uma instrucao ("Cancele o
  // contrato...", "Encerre o atendimento..."). Reproduzido de forma real
  // nesta missao: "Cancele o contrato da Maria." classificava
  // DESCONHECIDA (nao "cancelar" literal), o que fazia
  // `isaToolSelection.js` NAO filtrar por intent (DESCONHECIDA = sinal
  // insuficiente, de proposito) e escolher a tool de LEITURA padrao do
  // agente (`consultarContrato`) em silencio, respondendo "confirmado"
  // para uma operacao de escrita nunca executada. Puramente aditivo —
  // array de dado, mesmo padrao das correcoes anteriores.
  { intent: INTENCOES.CANCELAR, palavrasChave: ['cancelar', 'cancele', 'desmarcar', 'desmarque', 'encerrar', 'encerre', 'suspender', 'suspenda'] },
  { intent: INTENCOES.EXCLUIR, palavrasChave: ['excluir', 'exclua', 'deletar', 'delete', 'remover', 'remova', 'apagar', 'apague'] },
  { intent: INTENCOES.REABRIR, palavrasChave: ['reabrir', 'reabra'] },
  // Missao 045 (ISA Conversational Write Enablement, Frente A) — formas
  // conjugadas/imperativas ('atualize','altere','mude',...) somadas as
  // infinitivas ja existentes. Achado direto de verificacao em sandbox:
  // a mensagem de exemplo do enunciado ('ISA, atualize a observacao do
  // lead X') so continha 'atualizar' (infinitivo) no catalogo — o
  // classificador usa casamento de PALAVRA EXATA (\b...\b), entao
  // 'atualize' nunca batia, e o intent ficava DESCONHECIDA mesmo para o
  // proprio exemplo da missao (a selecao de tool ainda funcionava via
  // OPERACOES.ATUALIZAR, mas o eixo INTENT ficava incorretamente vazio).
  // Puramente aditivo — array de dado, nao logica; mesma disciplina do
  // resto deste catalogo.
  { intent: INTENCOES.ALTERAR, palavrasChave: ['alterar', 'altere', 'mudar', 'mude', 'atualizar', 'atualize', 'editar', 'edite', 'corrigir', 'corrija', 'trocar', 'troque'] },
  { intent: INTENCOES.CRIAR, palavrasChave: ['criar', 'crie', 'cadastrar', 'cadastre', 'cadastro', 'novo', 'nova', 'registrar', 'registre', 'abrir', 'abra'] },
  { intent: INTENCOES.APROVAR, palavrasChave: ['aprovar', 'aprove', 'autorizar', 'autorize', 'liberar', 'libere'] },
  { intent: INTENCOES.PAGAR, palavrasChave: ['pagar', 'pague', 'pagamento', 'quitar', 'quite'] },
  { intent: INTENCOES.ENVIAR, palavrasChave: ['enviar', 'envie', 'mandar', 'mande', 'encaminhar', 'encaminhe'] },
  { intent: INTENCOES.GERAR, palavrasChave: ['gerar', 'gere', 'emitir', 'emita', 'imprimir', 'imprima'] },
  // Missao 050B, Frente B — mesmo achado/disciplina da Missao 045 (ver
  // comentario de ALTERAR acima): incidente real (Missao 050, diagnostico
  // do WORKFLOW_NOT_IMPLEMENTED) mostrou que a mensagem de exemplo da
  // propria missao ('ISA, verifique a cobertura...') so continha a forma
  // conjugada 'verifique', ausente do catalogo (so 'verificar' existia) —
  // o casamento e por PALAVRA EXATA (\b...\b), entao 'verifique' nunca
  // batia e o intent ficava DESCONHECIDA. Puramente aditivo — mesmas
  // formas conjugadas/imperativas dos verbos ja existentes no catalogo
  // (analisar/avaliar/checar/revisar), nunca um verbo novo. As demais
  // intencoes do catalogo com o mesmo gap (CRIAR/APROVAR/PAGAR/ENVIAR/
  // GERAR/EXECUTAR/INFORMAR/CONSULTAR) ficam registradas como BACKLOG —
  // fora do escopo desta rodada (Missao 050B so aprovou este catalogo,
  // por ter um incidente real associado).
  { intent: INTENCOES.ANALISAR, palavrasChave: ['analisar', 'analise', 'verificar', 'verifique', 'avaliar', 'avalie', 'checar', 'cheque', 'revisar', 'revise'] },
  { intent: INTENCOES.EXECUTAR, palavrasChave: ['executar', 'execute', 'rodar', 'rode', 'processar', 'processe', 'iniciar', 'inicie'] },
  { intent: INTENCOES.INFORMAR, palavrasChave: ['informar', 'informe', 'avisar', 'avise', 'comunicar', 'comunique', 'notificar', 'notifique'] },
  { intent: INTENCOES.CONSULTAR, palavrasChave: ['consultar', 'ver', 'buscar', 'mostrar', 'qual', 'quais', 'quanto', 'quando', 'onde', 'listar'] },
]);

function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // remove acentos (diacriticos combinantes) para casar 'esta' com 'esta com acento'
}

/**
 * Classifica a intencao de uma mensagem (texto livre, ja normalizado pelo
 * ingress). Retorna sempre um objeto — nunca lanca. Se `envelope.intent`
 * ja veio pre-classificado pelo chamador (ex.: um canal que ja fez sua
 * propria triagem, como o futuro IWA), este modulo NAO reclassifica — o
 * dado explicito do chamador tem precedencia sobre a heuristica lexical
 * (mesma regra de "nao inferir quando ja ha evidencia" de isaIdentity.js).
 */
export function classificarIntencao(envelope) {
  if (envelope && envelope.intent && typeof envelope.intent === 'string') {
    const preClassificada = envelope.intent.toUpperCase();
    if (Object.values(INTENCOES).includes(preClassificada)) {
      return Object.freeze({ intent: preClassificada, origem: 'PRE_CLASSIFICADA', confianca: 'CONFIRMADA' });
    }
  }

  const texto = normalizarTexto(envelope && envelope.message);
  if (!texto) {
    return Object.freeze({ intent: INTENCOES.DESCONHECIDA, origem: 'LEXICAL', confianca: 'BAIXA', motivo: 'mensagem vazia (entrada so com anexos)' });
  }

  for (const { intent, palavrasChave } of CATALOGO_INTENCOES) {
    for (const palavra of palavrasChave) {
      const padrao = new RegExp(`\\b${palavra}\\b`, 'i');
      if (padrao.test(texto)) {
        return Object.freeze({ intent, origem: 'LEXICAL', confianca: 'MEDIA', palavraCasada: palavra });
      }
    }
  }

  return Object.freeze({ intent: INTENCOES.DESCONHECIDA, origem: 'LEXICAL', confianca: 'BAIXA', motivo: 'nenhuma palavra-chave do catalogo casou' });
}
