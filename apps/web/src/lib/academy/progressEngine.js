/**
 * progressEngine.js — Regras puras de progresso da Academia.
 * ============================================================================
 * ACADEMIA-001. Funções puras: sem PocketBase, sem React, sem relógio próprio
 * (quando a data importa, ela ENTRA como parâmetro). É o mesmo contrato de
 * determinismo já exigido dos demais motores do sistema (AI-07).
 *
 * O serviço (`services/academiaService.js`) lê e grava; este arquivo apenas
 * DECIDE. Assim a regra de "quando uma aula conta como concluída" existe em um
 * único lugar, testável sem infraestrutura.
 */

export const STATUS_PROGRESSO = Object.freeze({
  NAO_INICIADO: 'nao_iniciado',
  EM_ANDAMENTO: 'em_andamento',
  CONCLUIDO:    'concluido',
});

/** Percentual mínimo de um vídeo para a aula contar como assistida. Não é
 *  100% de propósito: os últimos segundos costumam ser encerramento/vinheta,
 *  e exigir o frame final transforma treinamento em burocracia. */
export const PERCENTUAL_CONCLUSAO_VIDEO = 90;

/**
 * Índice rápido dos registros de progresso do usuário.
 * @param {Array<{conteudo_id:string,status:string,percentual?:number}>} registros
 * @returns {Map<string, object>}
 */
export const indexarProgresso = (registros = []) => {
  const mapa = new Map();
  (registros || []).forEach((r) => {
    if (r && typeof r.conteudo_id === 'string') mapa.set(r.conteudo_id, r);
  });
  return mapa;
};

/** Status de um conteúdo específico (default: não iniciado). */
export const statusDoConteudo = (mapa, conteudoId) => {
  const reg = mapa instanceof Map ? mapa.get(conteudoId) : null;
  return reg?.status ?? STATUS_PROGRESSO.NAO_INICIADO;
};

export const conteudoConcluido = (mapa, conteudoId) =>
  statusDoConteudo(mapa, conteudoId) === STATUS_PROGRESSO.CONCLUIDO;

/** Percentual inteiro 0–100, seguro contra divisão por zero. */
export const percentual = (parte, total) => {
  if (!total || total <= 0) return 0;
  const pct = Math.round((parte / total) * 100);
  return Math.max(0, Math.min(100, pct));
};

/** Todas as aulas de um curso, em ordem de módulo/aula. */
export const aulasDoCurso = (curso) =>
  (curso?.modulos || []).flatMap((m) => m.aulas || []);

/**
 * Progresso de um curso.
 * @returns {{totalAulas:number, concluidas:number, emAndamento:number,
 *            percentual:number, concluido:boolean, proximaAulaId:string|null}}
 */
export const progressoDoCurso = (curso, mapa) => {
  const aulas = aulasDoCurso(curso);
  const total = aulas.length;
  let concluidas = 0;
  let emAndamento = 0;
  let proximaAulaId = null;

  aulas.forEach((a) => {
    const st = statusDoConteudo(mapa, a.id);
    if (st === STATUS_PROGRESSO.CONCLUIDO) concluidas += 1;
    else {
      if (st === STATUS_PROGRESSO.EM_ANDAMENTO) emAndamento += 1;
      if (proximaAulaId === null) proximaAulaId = a.id;
    }
  });

  return {
    totalAulas: total,
    concluidas,
    emAndamento,
    percentual: percentual(concluidas, total),
    concluido: total > 0 && concluidas === total,
    // curso concluído não tem "próxima aula" — a UI deve oferecer a avaliação
    proximaAulaId,
  };
};

/**
 * Progresso de uma trilha. `cursos` é a lista JÁ RESOLVIDA (objetos), não IDs —
 * a resolução de ID→objeto é responsabilidade do catálogo, não deste motor.
 */
export const progressoDaTrilha = (trilhaObj, cursos = [], mapa) => {
  const relevantes = cursos.filter(Boolean);
  let aulasTotais = 0;
  let aulasConcluidas = 0;
  let cursosConcluidos = 0;
  let proximoCursoId = null;

  relevantes.forEach((c) => {
    const p = progressoDoCurso(c, mapa);
    aulasTotais += p.totalAulas;
    aulasConcluidas += p.concluidas;
    if (p.concluido) cursosConcluidos += 1;
    else if (proximoCursoId === null) proximoCursoId = c.id;
  });

  return {
    trilhaId: trilhaObj?.id ?? null,
    totalCursos: relevantes.length,
    cursosConcluidos,
    totalAulas: aulasTotais,
    aulasConcluidas,
    // percentual da trilha é por AULA, não por curso: um curso de 12 aulas não
    // pode valer o mesmo que um de 2 — senão o aluno vê 50% com 2 aulas feitas.
    percentual: percentual(aulasConcluidas, aulasTotais),
    concluida: relevantes.length > 0 && cursosConcluidos === relevantes.length,
    proximoCursoId,
  };
};

/**
 * Decide o novo estado de progresso de uma aula a partir de um evento de uso.
 * Função pura: devolve o PAYLOAD a persistir, não persiste nada.
 *
 * Regras:
 *  • abrir a aula   → em_andamento (nunca rebaixa um concluído)
 *  • concluir       → concluido (idempotente)
 *  • assistir vídeo → concluído quando ≥ PERCENTUAL_CONCLUSAO_VIDEO
 *
 * @param {'abrir'|'concluir'|'video'} evento
 */
export const proximoEstadoDaAula = (registroAtual, evento, dados = {}, agoraISO = null) => {
  const atual = registroAtual?.status ?? STATUS_PROGRESSO.NAO_INICIADO;
  const jaConcluido = atual === STATUS_PROGRESSO.CONCLUIDO;
  const base = {
    status: atual,
    percentual: registroAtual?.percentual ?? 0,
    ultima_visita_em: agoraISO ?? registroAtual?.ultima_visita_em ?? null,
    concluido_em: registroAtual?.concluido_em ?? null,
  };

  if (evento === 'abrir') {
    if (jaConcluido) return { ...base };
    return { ...base, status: STATUS_PROGRESSO.EM_ANDAMENTO, percentual: Math.max(base.percentual, 1) };
  }

  if (evento === 'concluir') {
    if (jaConcluido) return { ...base };
    return { ...base, status: STATUS_PROGRESSO.CONCLUIDO, percentual: 100, concluido_em: agoraISO };
  }

  if (evento === 'video') {
    const pct = Math.max(0, Math.min(100, Math.round(Number(dados.percentual) || 0)));
    const alcancou = pct >= PERCENTUAL_CONCLUSAO_VIDEO;
    if (jaConcluido) return { ...base, percentual: Math.max(base.percentual, pct) };
    return {
      ...base,
      status: alcancou ? STATUS_PROGRESSO.CONCLUIDO : STATUS_PROGRESSO.EM_ANDAMENTO,
      percentual: Math.max(base.percentual, pct),
      concluido_em: alcancou ? agoraISO : base.concluido_em,
      segundos_video: Math.max(0, Math.round(Number(dados.segundos) || 0)),
    };
  }

  return base;
};

/** Resumo para a tela inicial da Academia. */
export const resumoDoAluno = (trilhasComCursos = [], mapa) => {
  const trilhas = trilhasComCursos.map(({ trilha: t, cursos }) => ({
    trilha: t,
    progresso: progressoDaTrilha(t, cursos, mapa),
  }));
  const totalAulas = trilhas.reduce((s, x) => s + x.progresso.totalAulas, 0);
  const aulasConcluidas = trilhas.reduce((s, x) => s + x.progresso.aulasConcluidas, 0);
  return {
    trilhas,
    totalAulas,
    aulasConcluidas,
    percentualGeral: percentual(aulasConcluidas, totalAulas),
    trilhasConcluidas: trilhas.filter(x => x.progresso.concluida).length,
  };
};

export default {
  STATUS_PROGRESSO, PERCENTUAL_CONCLUSAO_VIDEO, indexarProgresso, statusDoConteudo,
  conteudoConcluido, percentual, aulasDoCurso, progressoDoCurso, progressoDaTrilha,
  proximoEstadoDaAula, resumoDoAluno,
};
