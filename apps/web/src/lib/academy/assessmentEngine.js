/**
 * assessmentEngine.js — Correção de avaliações (funções puras).
 * ============================================================================
 * ACADEMIA-001. Toda a régua de "acertou / passou / pode tentar de novo" vive
 * aqui. A UI apenas coleta respostas; o serviço apenas grava o resultado.
 *
 * Decisão deliberada: a correção acontece no CLIENTE, a partir do gabarito que
 * está no catálogo em código. Isso é adequado para treinamento interno (o
 * objetivo é capacitar, não impedir trapaça em concurso) e evita uma API nova.
 * O que protege a integridade do registro é a collection
 * `academia_avaliacao_tentativas` ser append-only para o próprio usuário
 * (update/delete só admin): o histórico de tentativas não pode ser reescrito.
 * Se um dia a certificação passar a ter valor externo, a correção migra para
 * um hook server-side sem mudar este contrato — por isso a função é pura.
 */

export const RESULTADO = Object.freeze({
  APROVADO: 'aprovado',
  REPROVADO: 'reprovado',
});

/**
 * Corrige uma avaliação.
 *
 * @param {object} avaliacao        — nó do catálogo (schema.avaliacao)
 * @param {Record<string,string>} respostas — { questaoId: alternativaId }
 * @returns {{nota:number, acertos:number, total:number, aprovado:boolean,
 *            resultado:string, questoes:Array}}
 */
export const corrigirAvaliacao = (avaliacao, respostas = {}) => {
  if (!avaliacao || !Array.isArray(avaliacao.questoes) || avaliacao.questoes.length === 0) {
    throw new Error('[assessmentEngine] avaliação inválida ou sem questões.');
  }
  const total = avaliacao.questoes.length;
  const detalhe = avaliacao.questoes.map((q) => {
    const respondida = respostas?.[q.id] ?? null;
    const acertou = respondida !== null && respondida === q.correta;
    return {
      questaoId: q.id,
      enunciado: q.enunciado,
      respondida,
      correta: q.correta,
      acertou,
      // A explicação é o que transforma a avaliação em aprendizado: aparece
      // sempre, inclusive no acerto (reforça o porquê), nunca só no erro.
      explicacao: q.explicacao || '',
      naoRespondida: respondida === null,
    };
  });

  const acertos = detalhe.filter(d => d.acertou).length;
  // Nota arredondada para inteiro — o aluno vê "80", não "79,999999".
  const nota = Math.round((acertos / total) * 100);
  const aprovado = nota >= avaliacao.notaMinima;

  return {
    avaliacaoId: avaliacao.id,
    nota,
    acertos,
    total,
    notaMinima: avaliacao.notaMinima,
    aprovado,
    resultado: aprovado ? RESULTADO.APROVADO : RESULTADO.REPROVADO,
    questoes: detalhe,
    naoRespondidas: detalhe.filter(d => d.naoRespondida).length,
  };
};

/** Tentativas de uma avaliação específica, ordenadas da mais antiga à mais nova. */
export const tentativasDaAvaliacao = (tentativas = [], avaliacaoId) =>
  (tentativas || [])
    .filter(t => t && t.avaliacao_id === avaliacaoId)
    .sort((a, b) => (a.tentativa ?? 0) - (b.tentativa ?? 0));

/**
 * Pode tentar de novo?
 *
 * Regra: quem já foi aprovado não precisa repetir (mas PODE, se quiser
 * reforçar — devolvemos `permitido: true` com `motivo: 'ja_aprovado'`, e a UI
 * decide se oferece; o que a regra impede é ESTOURAR o limite de tentativas
 * ainda reprovado).
 */
export const podeTentar = (avaliacao, tentativas = []) => {
  const anteriores = tentativasDaAvaliacao(tentativas, avaliacao.id);
  const jaAprovado = anteriores.some(t => t.aprovado === true);
  const usadas = anteriores.length;
  const proximaTentativa = usadas + 1;

  if (jaAprovado) {
    return { permitido: true, jaAprovado: true, usadas, proximaTentativa, restantes: Math.max(0, avaliacao.tentativasMax - usadas), motivo: 'ja_aprovado' };
  }
  if (usadas >= avaliacao.tentativasMax) {
    return {
      permitido: false, jaAprovado: false, usadas, proximaTentativa, restantes: 0,
      motivo: 'limite_atingido',
      mensagem: `Limite de ${avaliacao.tentativasMax} tentativas atingido. Procure o gestor da sua área para liberar uma nova tentativa após revisar o conteúdo.`,
    };
  }
  return { permitido: true, jaAprovado: false, usadas, proximaTentativa, restantes: avaliacao.tentativasMax - usadas, motivo: 'ok' };
};

/** Melhor tentativa (maior nota; empate → a mais recente). */
export const melhorTentativa = (tentativas = [], avaliacaoId) => {
  const lista = tentativasDaAvaliacao(tentativas, avaliacaoId);
  if (lista.length === 0) return null;
  return lista.reduce((melhor, t) => {
    if (!melhor) return t;
    if ((t.nota ?? 0) > (melhor.nota ?? 0)) return t;
    if ((t.nota ?? 0) === (melhor.nota ?? 0) && (t.tentativa ?? 0) > (melhor.tentativa ?? 0)) return t;
    return melhor;
  }, null);
};

/** True se existe alguma tentativa aprovada para a avaliação. */
export const aprovadoNaAvaliacao = (tentativas = [], avaliacaoId) =>
  tentativasDaAvaliacao(tentativas, avaliacaoId).some(t => t.aprovado === true);

/**
 * Monta o payload de persistência de uma tentativa (puro — não grava).
 * `agoraISO` entra como parâmetro para o resultado ser determinístico em teste.
 */
export const montarTentativa = ({ correcao, usuarioId, trilhaId = null, numeroTentativa, respostas, versaoAvaliacao = null, agoraISO }) => ({
  usuario_id: usuarioId,
  avaliacao_id: correcao.avaliacaoId,
  trilha_id: trilhaId,
  tentativa: numeroTentativa,
  nota: correcao.nota,
  acertos: correcao.acertos,
  total_questoes: correcao.total,
  aprovado: correcao.aprovado,
  respostas: respostas ?? {},
  versao_avaliacao: versaoAvaliacao,
  realizada_em: agoraISO,
});

export default {
  RESULTADO, corrigirAvaliacao, tentativasDaAvaliacao, podeTentar,
  melhorTentativa, aprovadoNaAvaliacao, montarTentativa,
};
