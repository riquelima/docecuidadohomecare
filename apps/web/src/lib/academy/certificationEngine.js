/**
 * certificationEngine.js — Elegibilidade e emissão de certificado (puro).
 * ============================================================================
 * ACADEMIA-001.
 *
 * REGRA INSTITUCIONAL (mandato §20):
 *   Trilha concluída + Avaliação aprovada + Exercícios obrigatórios aprovados
 *   = Certificação
 *
 * Este motor NÃO emite nada: ele responde "pode?" e monta o payload. Quem
 * grava é o serviço — e a collection `academia_certificados` tem índice único
 * por (usuário, trilha, versão do catálogo), então duas emissões concorrentes
 * do mesmo certificado não podem duplicar (mesma disciplina de idempotência
 * já usada na geração financeira).
 */

import { progressoDaTrilha } from './progressEngine.js';
import { aprovadoNaAvaliacao, melhorTentativa } from './assessmentEngine.js';

export const STATUS_CERTIFICADO = Object.freeze({
  VIGENTE:  'vigente',
  REVOGADO: 'revogado',
  EXPIRADO: 'expirado',
});

/** Validade institucional sugerida (meses). Reciclagem anual — ver
 *  docs/treinamento/CURRICULO.md §Reciclagem. */
export const VALIDADE_MESES = 12;

export const MOTIVO_PENDENCIA = Object.freeze({
  TRILHA_INCOMPLETA:    'trilha_incompleta',
  AVALIACAO_PENDENTE:   'avaliacao_pendente',
  EXERCICIO_PENDENTE:   'exercicio_pendente',
});

/**
 * Avalia a elegibilidade do aluno a certificado numa trilha.
 *
 * @param {object}   p
 * @param {object}   p.trilha       — nó do catálogo
 * @param {object[]} p.cursos       — cursos resolvidos da trilha
 * @param {object[]} p.avaliacoes   — avaliações resolvidas exigidas pela trilha
 * @param {Map}      p.progressoMap — índice de progresso (progressEngine)
 * @param {object[]} p.tentativas   — tentativas do usuário
 * @param {string[]} p.exerciciosObrigatorios — IDs exigidos
 * @returns {{elegivel:boolean, pendencias:Array, progresso:object, notaFinal:number|null}}
 */
export const avaliarElegibilidade = ({
  trilha, cursos = [], avaliacoes = [], progressoMap,
  tentativas = [], exerciciosObrigatorios = [],
}) => {
  const pendencias = [];
  const progresso = progressoDaTrilha(trilha, cursos, progressoMap);

  if (!progresso.concluida) {
    pendencias.push({
      motivo: MOTIVO_PENDENCIA.TRILHA_INCOMPLETA,
      descricao: `Faltam ${progresso.totalAulas - progresso.aulasConcluidas} aula(s) para concluir a trilha.`,
      restante: progresso.totalAulas - progresso.aulasConcluidas,
    });
  }

  const notas = [];
  avaliacoes.filter(Boolean).forEach((av) => {
    if (!aprovadoNaAvaliacao(tentativas, av.id)) {
      pendencias.push({
        motivo: MOTIVO_PENDENCIA.AVALIACAO_PENDENTE,
        descricao: `Avaliação "${av.titulo}" ainda não foi aprovada (nota mínima ${av.notaMinima}).`,
        avaliacaoId: av.id,
      });
    } else {
      const melhor = melhorTentativa(tentativas, av.id);
      if (melhor && typeof melhor.nota === 'number') notas.push(melhor.nota);
    }
  });

  // ACADEMIA-001 (2026-08-28): o MESMO exercício pode ser exigido por mais de um
  // curso da mesma trilha — no catálogo publicado, `ex.ops.01` é obrigatório em
  // "curso.ops.pacientes" E em "curso.ops.workspace"; `ex.fin.04`, em
  // "curso.fin.adiantamentos_despesas" E em "curso.fin.fluxo_caixa". Sem
  // deduplicar, a mesma pendência era empilhada duas vezes: a página de
  // certificados listava duas linhas IDÊNTICAS ("Exercício prático obrigatório
  // ainda não concluído.", sem nada que as distinguisse) e anunciava
  // "7 pendências" onde havia 6 coisas a fazer — um aluno que fizesse tudo
  // ainda leria que faltava algo. A exigência é sobre o CONJUNTO de exercícios,
  // não sobre quantas vezes o catálogo os referencia; deduplicar aqui, no
  // motor, conserta para todo chamador (o hook já deduplicava do outro lado, ao
  // montar `evidencias.exercicios_autodeclarados`).
  [...new Set(exerciciosObrigatorios)].forEach((exId) => {
    const reg = progressoMap instanceof Map ? progressoMap.get(exId) : null;
    if (!reg || reg.status !== 'concluido') {
      pendencias.push({
        motivo: MOTIVO_PENDENCIA.EXERCICIO_PENDENTE,
        descricao: 'Exercício prático obrigatório ainda não concluído.',
        exercicioId: exId,
      });
    }
  });

  // Nota final = média das melhores notas das avaliações aprovadas.
  const notaFinal = notas.length > 0
    ? Math.round(notas.reduce((s, n) => s + n, 0) / notas.length)
    : null;

  return { elegivel: pendencias.length === 0, pendencias, progresso, notaFinal };
};

/**
 * Hash curto determinístico (djb2 → base36). Não é criptografia: serve para
 * dar ao código do certificado um sufixo estável e não sequencial, verificável
 * por recomputação. Determinístico de propósito — o teste consegue afirmar o
 * código exato, e a mesma emissão nunca gera dois códigos diferentes.
 */
export const hashCurto = (texto) => {
  let h = 5381;
  const s = String(texto);
  for (let i = 0; i < s.length; i += 1) {
    h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; // h*33 + c, sem sinal
  }
  return h.toString(36).toUpperCase().padStart(6, '0').slice(-6);
};

/**
 * Código público do certificado: `CERT-<TRILHA>-<ANO>-<HASH6>`.
 * Ex.: CERT-FIN-2026-4KJ2ZP
 */
export const gerarCodigoCertificado = ({ trilhaCodigo, usuarioId, emitidoEmISO }) => {
  const ano = String(emitidoEmISO || '').slice(0, 4) || '0000';
  const sigla = String(trilhaCodigo || 'GERAL')
    .toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'GERAL';
  return `CERT-${sigla}-${ano}-${hashCurto(`${usuarioId}|${trilhaCodigo}|${emitidoEmISO}`)}`;
};

/** Soma meses a uma data ISO, devolvendo ISO (puro, sem timezone local). */
export const somarMeses = (iso, meses) => {
  // ACADEMIA-001 (2026-08-28): a guarda de NaN abaixo, sozinha, NÃO cobria
  // entrada ausente. `new Date(null)` não é Invalid Date — o null é coagido a
  // 0 e vira 1970-01-01 (o mesmo vale para `false` e para o número 0). Com
  // isso, uma data de emissão ausente atravessava esta função em silêncio e
  // `montarCertificado` gravava `valido_ate: '1971-01-01...'`: um certificado
  // NASCIDO EXPIRADO, que `estaExpirado()` marcaria como vencido sem que erro
  // algum aparecesse em lugar nenhum. O contrato da função é "data ISO entra,
  // ISO sai; entrada inválida devolve null" — então o tipo é verificado antes
  // da coerção. Coberto em __tests__/certificationEngine.test.js.
  if (typeof iso !== 'string' && !(iso instanceof Date)) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const alvo = new Date(Date.UTC(
    d.getUTCFullYear(), d.getUTCMonth() + meses, d.getUTCDate(),
    d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(),
  ));
  return alvo.toISOString();
};

/**
 * Monta o payload do certificado (puro — não grava).
 * `evidencias` registra O QUE sustentou a emissão: sem isso, um certificado é
 * apenas uma afirmação; com isso, é auditável.
 */
export const montarCertificado = ({
  trilha, usuario, elegibilidade, versaoCatalogo, emitidoEmISO, tentativas = [],
  exerciciosAutodeclarados = [],
}) => {
  if (!elegibilidade?.elegivel) {
    throw new Error('[certificationEngine] certificado não pode ser montado sem elegibilidade confirmada.');
  }
  const codigo = gerarCodigoCertificado({
    trilhaCodigo: trilha.codigo, usuarioId: usuario.id, emitidoEmISO,
  });
  return {
    usuario_id: usuario.id,
    usuario_nome: usuario.nome || usuario.name || '',
    perfil: usuario.role || '',
    codigo,
    trilha_id: trilha.id,
    trilha_titulo: trilha.titulo,
    nota_final: elegibilidade.notaFinal ?? null,
    status: STATUS_CERTIFICADO.VIGENTE,
    versao_catalogo: versaoCatalogo,
    emitido_em: emitidoEmISO,
    valido_ate: somarMeses(emitidoEmISO, VALIDADE_MESES),
    evidencias: {
      aulas_concluidas: elegibilidade.progresso.aulasConcluidas,
      total_aulas: elegibilidade.progresso.totalAulas,
      cursos_concluidos: elegibilidade.progresso.cursosConcluidos,
      total_cursos: elegibilidade.progresso.totalCursos,
      avaliacoes: (tentativas || [])
        .filter(t => t.aprovado)
        .map(t => ({ avaliacao_id: t.avaliacao_id, nota: t.nota, tentativa: t.tentativa })),
      // ACAD-QA-004: a prática é AUTODECLARADA pelo aluno, não validada por
      // instrutor. Fica nomeada como tal na evidência para que ninguém leia o
      // certificado como comprovação de avaliação prática — essa é a
      // Certificação Operacional, presencial, que este documento não substitui.
      exercicios_autodeclarados: [...exerciciosAutodeclarados],
      pratica_validada_por_instrutor: false,
    },
  };
};

/** Certificado vencido em relação a uma data de referência. */
export const estaExpirado = (certificado, agoraISO) => {
  if (!certificado?.valido_ate) return false;
  return new Date(certificado.valido_ate).getTime() < new Date(agoraISO).getTime();
};

export default {
  STATUS_CERTIFICADO, VALIDADE_MESES, MOTIVO_PENDENCIA, avaliarElegibilidade,
  gerarCodigoCertificado, hashCurto, somarMeses, montarCertificado, estaExpirado,
};
