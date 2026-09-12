/**
 * catalog/index.js — Montagem e índices do catálogo da Academia.
 * ============================================================================
 * ACADEMIA-001 · ADR-ACAD-001.
 *
 * Este arquivo é o ÚNICO ponto de acesso ao catálogo. Ele:
 *   1. reúne trilhas, cursos, aulas, avaliações e exercícios;
 *   2. VALIDA a integridade referencial na carga do módulo (IDs duplicados,
 *      curso apontado por trilha que não existe, avaliação/exercício órfãos);
 *   3. constrói os índices que a UI e a ajuda contextual consultam em O(1).
 *
 * POR QUE VALIDAR NA CARGA E NÃO EM TESTE
 * ---------------------------------------
 * O teste protege o CI; a validação na carga protege o aluno. Se alguém
 * publicar um catálogo inconsistente, é melhor a Academia falhar alto no
 * desenvolvimento do que renderizar uma trilha com curso fantasma em produção.
 * O custo é uma varredura O(n) uma única vez por sessão — o catálogo é dado
 * estático de algumas centenas de nós.
 *
 * PUREZA: nenhum acesso a rede, PocketBase, React ou relógio. O status em
 * runtime (`academia_conteudo_status`) é aplicado por cima, na camada de
 * serviço — o catálogo em código carrega o status PADRÃO de cada conteúdo.
 */

import { STATUS_CONTEUDO, STATUS_VISIVEL_AO_ALUNO } from './schema.js';
import { TRILHAS, TRILHAS_POR_ID, trilhasDoPerfil, PERFIS_REAIS } from './trilhas.js';
import { AVALIACOES, AVALIACOES_POR_ID } from './avaliacoes.js';
import { EXERCICIOS, EXERCICIOS_POR_ID } from './exercicios.js';

import CURSOS_ONBOARDING from './cursos/onboarding.js';
import CURSOS_COMERCIAL from './cursos/comercial.js';
import CURSOS_OPERACIONAL from './cursos/operacional.js';
import CURSOS_ASSISTENCIAL from './cursos/assistencial.js';
import CURSOS_FINANCEIRO from './cursos/financeiro.js';
import CURSOS_DOCUMENTOS from './cursos/documentos.js';
import CURSOS_RH from './cursos/rh.js';
import CURSOS_GESTAO from './cursos/gestao.js';
import CURSOS_ADMINISTRACAO from './cursos/administracao.js';

const falhar = (msg) => { throw new Error(`[academy/catalog] ${msg}`); };

// ── 1. Montagem ─────────────────────────────────────────────────────────────

export const CURSOS = Object.freeze([
  ...CURSOS_ONBOARDING,
  ...CURSOS_GESTAO,
  ...CURSOS_COMERCIAL,
  ...CURSOS_OPERACIONAL,
  ...CURSOS_FINANCEIRO,
  ...CURSOS_ASSISTENCIAL,
  ...CURSOS_RH,
  ...CURSOS_DOCUMENTOS,
  ...CURSOS_ADMINISTRACAO,
]);

export const AULAS = Object.freeze(
  CURSOS.flatMap((c) =>
    c.modulos.flatMap((m) =>
      m.aulas.map((a) => Object.freeze({ ...a, cursoId: c.id, moduloId: m.id })),
    ),
  ),
);

// ── 2. Índices ──────────────────────────────────────────────────────────────

const indexarPorId = (lista, rotulo) => {
  const mapa = {};
  lista.forEach((item) => {
    if (mapa[item.id]) falhar(`${rotulo}: id duplicado "${item.id}".`);
    mapa[item.id] = item;
  });
  return Object.freeze(mapa);
};

export const CURSOS_POR_ID = indexarPorId(CURSOS, 'cursos');
export const AULAS_POR_ID = indexarPorId(AULAS, 'aulas');

/** Feature ID → aulas que a ensinam. É o índice da ajuda contextual. */
export const AULAS_POR_FEATURE = Object.freeze(
  AULAS.reduce((acc, aula) => {
    aula.features.forEach((f) => { (acc[f] ||= []).push(aula); });
    return acc;
  }, {}),
);

/** Feature ID → cursos que a cobrem (derivado das aulas, sem duplicata). */
export const CURSOS_POR_FEATURE = Object.freeze(
  Object.fromEntries(
    Object.entries(AULAS_POR_FEATURE).map(([feature, aulas]) => {
      const vistos = new Set();
      const cursos = [];
      aulas.forEach((a) => {
        if (!vistos.has(a.cursoId)) { vistos.add(a.cursoId); cursos.push(CURSOS_POR_ID[a.cursoId]); }
      });
      return [feature, Object.freeze(cursos)];
    }),
  ),
);

// ── 3. Integridade referencial (executada na carga) ─────────────────────────

const validarIntegridade = () => {
  // 3.1 trilha → curso
  const trilhaIds = new Set();
  TRILHAS.forEach((t) => {
    if (trilhaIds.has(t.id)) falhar(`trilhas: id duplicado "${t.id}".`);
    trilhaIds.add(t.id);
    t.cursos.forEach((cid) => {
      if (!CURSOS_POR_ID[cid]) falhar(`trilha "${t.id}" referencia curso inexistente "${cid}".`);
    });
    t.perfis.forEach((p) => {
      if (!PERFIS_REAIS.includes(p)) falhar(`trilha "${t.id}": perfil inexistente "${p}".`);
    });
  });

  // 3.2 curso órfão — curso publicado que nenhuma trilha oferece é conteúdo
  //     inalcançável: o aluno nunca chega nele. Falha alto.
  const cursosEmTrilha = new Set(TRILHAS.flatMap((t) => t.cursos));
  CURSOS.forEach((c) => {
    if (c.status === STATUS_CONTEUDO.PUBLISHED && !cursosEmTrilha.has(c.id)) {
      falhar(`curso "${c.id}" está publicado mas não pertence a nenhuma trilha.`);
    }
    if (c.avaliacaoId && !AVALIACOES_POR_ID[c.avaliacaoId]) {
      falhar(`curso "${c.id}" referencia avaliação inexistente "${c.avaliacaoId}".`);
    }
    c.exerciciosObrigatorios.forEach((eid) => {
      if (!EXERCICIOS_POR_ID[eid]) falhar(`curso "${c.id}" exige exercício inexistente "${eid}".`);
    });
  });

  // 3.3 aula → exercício
  AULAS.forEach((a) => {
    if (a.exercicioId && !EXERCICIOS_POR_ID[a.exercicioId]) {
      falhar(`aula "${a.id}" referencia exercício inexistente "${a.exercicioId}".`);
    }
  });

  // 3.4 exercício órfão — exercício que nenhuma aula nem curso referencia é
  //     conteúdo que o aluno nunca alcança. Mesma lógica do curso fora de
  //     trilha: o catálogo não pode conter material inacessível.
  const exerciciosReferenciados = new Set([
    ...CURSOS.flatMap((c) => c.exerciciosObrigatorios),
    ...AULAS.map((a) => a.exercicioId).filter(Boolean),
  ]);
  EXERCICIOS.forEach((e) => {
    if (e.status === STATUS_CONTEUDO.PUBLISHED && !exerciciosReferenciados.has(e.id)) {
      falhar(`exercício "${e.id}" está publicado mas nenhuma aula ou curso o referencia.`);
    }
  });

  // 3.5 módulo com id duplicado entre cursos
  const moduloIds = new Set();
  CURSOS.forEach((c) => c.modulos.forEach((m) => {
    if (moduloIds.has(m.id)) falhar(`módulos: id duplicado "${m.id}".`);
    moduloIds.add(m.id);
  }));
};

validarIntegridade();

// ── 4. Consultas ────────────────────────────────────────────────────────────

const visivel = (item, statusOverrides) => {
  const status = statusOverrides?.[item.id] ?? item.status;
  return STATUS_VISIVEL_AO_ALUNO.includes(status);
};

/**
 * Trilhas oferecidas a um perfil, já com os cursos resolvidos e filtrados por
 * visibilidade. `statusOverrides` é o mapa vindo de `academia_conteudo_status`
 * (id → status); ausente, vale o status padrão do catálogo.
 */
export const trilhasParaPerfil = (perfil, statusOverrides = null) =>
  trilhasDoPerfil(perfil)
    .filter((t) => visivel(t, statusOverrides))
    .map((t) => Object.freeze({
      ...t,
      cursosResolvidos: Object.freeze(
        t.cursos.map((cid) => CURSOS_POR_ID[cid]).filter((c) => visivel(c, statusOverrides)),
      ),
    }));

/** Curso com trilha de origem e avaliação resolvida — o que a página do curso precisa. */
export const cursoCompleto = (cursoId) => {
  const curso = CURSOS_POR_ID[cursoId];
  if (!curso) return null;
  const trilhaDoCurso = TRILHAS.find((t) => t.cursos.includes(cursoId)) || null;
  return Object.freeze({
    ...curso,
    trilha: trilhaDoCurso,
    avaliacao: curso.avaliacaoId ? AVALIACOES_POR_ID[curso.avaliacaoId] : null,
  });
};

/** Aula com curso, módulo, exercício e navegação anterior/próxima já resolvidos. */
export const aulaCompleta = (aulaId) => {
  const aula = AULAS_POR_ID[aulaId];
  if (!aula) return null;
  const curso = CURSOS_POR_ID[aula.cursoId];
  const sequencia = curso.modulos.flatMap((m) => m.aulas.map((a) => a.id));
  const i = sequencia.indexOf(aulaId);
  return Object.freeze({
    ...aula,
    curso,
    modulo: curso.modulos.find((m) => m.id === aula.moduloId) || null,
    exercicio: aula.exercicioId ? EXERCICIOS_POR_ID[aula.exercicioId] : null,
    anteriorId: i > 0 ? sequencia[i - 1] : null,
    proximaId: i >= 0 && i < sequencia.length - 1 ? sequencia[i + 1] : null,
    posicao: i + 1,
    totalNoCurso: sequencia.length,
  });
};

/**
 * Aulas que ensinam uma funcionalidade — o motor do "Aprender esta
 * funcionalidade" da ajuda contextual. Filtra por perfil quando informado,
 * para não oferecer aula de tela que o usuário não acessa.
 */
export const aulasParaFeature = (featureId, perfil = null) => {
  const aulas = AULAS_POR_FEATURE[featureId] || [];
  if (!perfil) return aulas;
  return aulas.filter((a) => CURSOS_POR_ID[a.cursoId].perfis.includes(perfil));
};

/** Busca textual simples no catálogo (título e objetivo). Sem dependências. */
export const buscarNoCatalogo = (termo, perfil = null) => {
  const q = String(termo || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const combina = (t) => String(t || '').toLowerCase().includes(q);
  const doPerfil = (c) => !perfil || c.perfis.includes(perfil);
  return [
    ...CURSOS.filter((c) => doPerfil(c) && (combina(c.titulo) || combina(c.objetivo)))
      .map((c) => ({ tipo: 'curso', id: c.id, titulo: c.titulo, contexto: c.codigo })),
    ...AULAS.filter((a) => doPerfil(CURSOS_POR_ID[a.cursoId]) && (combina(a.titulo) || combina(a.objetivo)))
      .map((a) => ({ tipo: 'aula', id: a.id, titulo: a.titulo, contexto: CURSOS_POR_ID[a.cursoId].titulo })),
  ];
};

/** Estatísticas do catálogo — usadas pela área administrativa e pelos testes. */
export const estatisticasCatalogo = () => Object.freeze({
  trilhas: TRILHAS.length,
  cursos: CURSOS.length,
  aulas: AULAS.length,
  avaliacoes: AVALIACOES.length,
  questoes: AVALIACOES.reduce((s, a) => s + a.questoes.length, 0),
  exercicios: EXERCICIOS.length,
  duracaoTotalMin: CURSOS.reduce((s, c) => s + c.duracaoMin, 0),
  featuresCobertas: Object.keys(AULAS_POR_FEATURE).length,
  videosReferenciados: [...new Set(AULAS.map((a) => a.videoCodigo).filter(Boolean))].length,
});

export {
  TRILHAS, TRILHAS_POR_ID, trilhasDoPerfil, PERFIS_REAIS,
  AVALIACOES, AVALIACOES_POR_ID,
  EXERCICIOS, EXERCICIOS_POR_ID,
  STATUS_CONTEUDO, STATUS_VISIVEL_AO_ALUNO,
};
