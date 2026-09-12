/**
 * lib/academy/index.js — API pública do módulo Academia.
 * ============================================================================
 * ACADEMIA-001.
 *
 * Fronteira do módulo: TODO consumidor (páginas, componentes, ajuda contextual,
 * serviço de dados) importa daqui — nunca de um arquivo interno. Isso permite
 * reorganizar o interior do módulo sem quebrar o resto do produto, do mesmo
 * modo que `@/design-system` congela sua API pública.
 *
 * O que existe aqui é PURO: catálogo + motores de cálculo. Nada nesta pasta
 * conversa com PocketBase ou React — a persistência mora em
 * `services/academiaService.js` e o estado em `hooks/useAcademia.js`.
 */

// ── Catálogo ────────────────────────────────────────────────────────────────
export {
  TRILHAS, TRILHAS_POR_ID, trilhasDoPerfil, trilhasParaPerfil, PERFIS_REAIS,
  CURSOS, CURSOS_POR_ID, cursoCompleto,
  AULAS, AULAS_POR_ID, aulaCompleta,
  AULAS_POR_FEATURE, CURSOS_POR_FEATURE, aulasParaFeature,
  AVALIACOES, AVALIACOES_POR_ID,
  EXERCICIOS, EXERCICIOS_POR_ID,
  buscarNoCatalogo, estatisticasCatalogo,
  STATUS_CONTEUDO, STATUS_VISIVEL_AO_ALUNO,
} from './catalog/index.js';

export { NIVEL, TIPO_BLOCO } from './catalog/schema.js';

// ── Registro de funcionalidades (ajuda contextual / conteúdo desatualizado) ──
export {
  FEATURES, FEATURE_IDS, SITUACAO_FEATURE, featuresDaRota, featureExiste, getFeature, featuresComRessalva,
} from './featureRegistry.js';

// ── Motores puros ───────────────────────────────────────────────────────────
export {
  STATUS_PROGRESSO, PERCENTUAL_CONCLUSAO_VIDEO,
  indexarProgresso, statusDoConteudo, conteudoConcluido, percentual,
  aulasDoCurso, progressoDoCurso, progressoDaTrilha,
  proximoEstadoDaAula, resumoDoAluno,
} from './progressEngine.js';

export {
  corrigirAvaliacao, tentativasDaAvaliacao, podeTentar,
  melhorTentativa, aprovadoNaAvaliacao, montarTentativa,
} from './assessmentEngine.js';

export {
  STATUS_CERTIFICADO, VALIDADE_MESES, MOTIVO_PENDENCIA,
  avaliarElegibilidade, gerarCodigoCertificado, montarCertificado,
  estaExpirado, hashCurto, somarMeses,
} from './certificationEngine.js';
