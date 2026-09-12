/**
 * schema.js — Contrato do catálogo da Academia (conteúdo em código).
 * ============================================================================
 * ACADEMIA-001 · ADR-ACAD-001.
 *
 * O catálogo (trilhas → cursos → módulos → aulas → conteúdo) vive em código,
 * como `menuConfig.js` e `helpContent.js`. Este arquivo é o CONTRATO desse
 * conteúdo: construtores que normalizam e VALIDAM cada nó na carga do módulo.
 *
 * Por que validar em vez de confiar no autor: o catálogo é escrito à mão por
 * várias pessoas ao longo do tempo. Um `id` duplicado, uma aula sem Feature ID
 * ou uma questão cuja alternativa correta não existe quebrariam a Academia em
 * runtime, na frente do aluno. Aqui isso vira erro imediato — e o teste de
 * integridade (`__tests__/catalog.integrity.test.js`) transforma em falha de
 * suíte, antes do deploy.
 *
 * NENHUM construtor acessa rede, PocketBase, React ou `Date.now()`: o catálogo
 * é dado puro e determinístico.
 */

import { featureExiste } from '../featureRegistry.js';

/** Ciclo de vida do conteúdo (§24 do mandato). O default do catálogo pode ser
 *  sobrescrito em runtime pela collection `academia_conteudo_status`. */
export const STATUS_CONTEUDO = Object.freeze({
  DRAFT:     'draft',
  REVIEW:    'review',
  PUBLISHED: 'published',
  OUTDATED:  'outdated',
  ARCHIVED:  'archived',
});

/** Conteúdo visível ao aluno. `outdated` continua visível (com aviso) porque
 *  esconder o material só porque o produto mudou deixaria o aluno sem nada. */
export const STATUS_VISIVEL_AO_ALUNO = Object.freeze([
  STATUS_CONTEUDO.PUBLISHED,
  STATUS_CONTEUDO.OUTDATED,
]);

export const NIVEL = Object.freeze({
  BASICO:        'basico',
  INTERMEDIARIO: 'intermediario',
  AVANCADO:      'avancado',
});

/** Tipos de bloco de conteúdo de uma aula. */
export const TIPO_BLOCO = Object.freeze({
  TEXTO:      'texto',       // parágrafo explicativo (o "porquê")
  PASSOS:     'passos',      // procedimento numerado (o "como")
  ALERTA:     'alerta',      // ressalva ativa do produto — consequência real
  DICA:       'dica',        // boa prática
  NAO_FAZER:  'nao_fazer',   // "o que NÃO fazer" (obrigatório em módulo crítico)
  TABELA:     'tabela',      // { colunas: [], linhas: [[]] }
  SCREENSHOT: 'screenshot',  // { arquivo, legenda } — tela real capturada
  VIDEO:      'video',       // { codigo } → resolve em academia_assets
  CITACAO:    'citacao',     // regra institucional destacada
});

const erro = (msg) => { throw new Error(`[academy/catalog] ${msg}`); };
const exigirTexto = (valor, campo, ctx) => {
  if (typeof valor !== 'string' || valor.trim() === '') erro(`${ctx}: campo "${campo}" é obrigatório.`);
  return valor;
};
const exigirLista = (valor, campo, ctx) => {
  if (!Array.isArray(valor) || valor.length === 0) erro(`${ctx}: "${campo}" deve ser uma lista não vazia.`);
  return valor;
};

/** Valida Feature IDs contra o registro — impede conteúdo órfão ou com typo. */
const validarFeatures = (features, ctx) => {
  const lista = Array.isArray(features) ? features : [];
  lista.forEach((f) => {
    if (!featureExiste(f)) erro(`${ctx}: Feature ID desconhecido "${f}" (ver lib/academy/featureRegistry.js).`);
  });
  return Object.freeze([...lista]);
};

const validarBloco = (bloco, ctx) => {
  const tipos = Object.values(TIPO_BLOCO);
  if (!bloco || typeof bloco !== 'object') erro(`${ctx}: bloco inválido.`);
  if (!tipos.includes(bloco.tipo)) erro(`${ctx}: tipo de bloco desconhecido "${bloco.tipo}".`);
  switch (bloco.tipo) {
    case TIPO_BLOCO.PASSOS:
      exigirLista(bloco.itens, 'itens', `${ctx} (passos)`);
      break;
    case TIPO_BLOCO.TABELA:
      exigirLista(bloco.colunas, 'colunas', `${ctx} (tabela)`);
      exigirLista(bloco.linhas, 'linhas', `${ctx} (tabela)`);
      break;
    case TIPO_BLOCO.SCREENSHOT:
      exigirTexto(bloco.arquivo, 'arquivo', `${ctx} (screenshot)`);
      break;
    case TIPO_BLOCO.VIDEO:
      exigirTexto(bloco.codigo, 'codigo', `${ctx} (video)`);
      break;
    default:
      exigirTexto(bloco.texto, 'texto', `${ctx} (${bloco.tipo})`);
  }
  return Object.freeze({ ...bloco });
};

/**
 * aula() — a menor unidade consumível da Academia.
 *
 * `features` é o que liga a aula à funcionalidade real do sistema: alimenta a
 * ajuda contextual ("Aprender esta funcionalidade") e a detecção de conteúdo
 * desatualizado. Aula sem feature é permitida apenas para conteúdo conceitual
 * (ex.: glossário), e por isso o campo é opcional — mas quando presente, é
 * validado contra o registro.
 */
export const aula = ({
  id, titulo, objetivo, duracaoMin = 5, nivel = NIVEL.BASICO,
  features = [], conteudo = [], videoCodigo = null, materiais = [],
  exercicioId = null, screenshots = [], status = STATUS_CONTEUDO.PUBLISHED,
}) => {
  const ctx = `aula "${id}"`;
  exigirTexto(id, 'id', ctx);
  exigirTexto(titulo, 'titulo', ctx);
  exigirTexto(objetivo, 'objetivo', ctx);
  if (!Object.values(STATUS_CONTEUDO).includes(status)) erro(`${ctx}: status inválido "${status}".`);
  return Object.freeze({
    tipo: 'aula',
    id, titulo, objetivo,
    duracaoMin: Number(duracaoMin) || 0,
    nivel,
    features: validarFeatures(features, ctx),
    conteudo: Object.freeze(conteudo.map((b, i) => validarBloco(b, `${ctx} bloco ${i}`))),
    videoCodigo,
    materiais: Object.freeze([...materiais]),
    exercicioId,
    screenshots: Object.freeze([...screenshots]),
    status,
  });
};

/** modulo() — agrupador de aulas dentro de um curso. */
export const modulo = ({ id, titulo, descricao = '', aulas = [] }) => {
  const ctx = `modulo "${id}"`;
  exigirTexto(id, 'id', ctx);
  exigirTexto(titulo, 'titulo', ctx);
  exigirLista(aulas, 'aulas', ctx);
  return Object.freeze({ tipo: 'modulo', id, titulo, descricao, aulas: Object.freeze([...aulas]) });
};

/** curso() — unidade de matrícula/progresso; pode ter uma avaliação final. */
export const curso = ({
  id, codigo, titulo, objetivo, perfis = [], nivel = NIVEL.BASICO,
  modulos = [], avaliacaoId = null, exerciciosObrigatorios = [],
  status = STATUS_CONTEUDO.PUBLISHED, ordem = 0,
}) => {
  const ctx = `curso "${id}"`;
  exigirTexto(id, 'id', ctx);
  exigirTexto(codigo, 'codigo', ctx);
  exigirTexto(titulo, 'titulo', ctx);
  exigirTexto(objetivo, 'objetivo', ctx);
  exigirLista(modulos, 'modulos', ctx);
  const aulas = modulos.flatMap(m => m.aulas);
  if (aulas.length === 0) erro(`${ctx}: nenhum curso pode existir sem aulas.`);
  return Object.freeze({
    tipo: 'curso', id, codigo, titulo, objetivo,
    perfis: Object.freeze([...perfis]), nivel,
    modulos: Object.freeze([...modulos]),
    avaliacaoId,
    exerciciosObrigatorios: Object.freeze([...exerciciosObrigatorios]),
    status, ordem,
    // derivados (cálculo puro, sem I/O)
    totalAulas: aulas.length,
    duracaoMin: aulas.reduce((s, a) => s + (a.duracaoMin || 0), 0),
  });
};

/** trilha() — currículo de um perfil real do sistema. */
export const trilha = ({
  id, codigo, titulo, descricao, perfis = [], cursos = [],
  obrigatoria = false, ordem = 0, status = STATUS_CONTEUDO.PUBLISHED,
}) => {
  const ctx = `trilha "${id}"`;
  exigirTexto(id, 'id', ctx);
  exigirTexto(codigo, 'codigo', ctx);
  exigirTexto(titulo, 'titulo', ctx);
  exigirTexto(descricao, 'descricao', ctx);
  exigirLista(cursos, 'cursos', ctx);
  return Object.freeze({
    tipo: 'trilha', id, codigo, titulo, descricao,
    perfis: Object.freeze([...perfis]),
    cursos: Object.freeze([...cursos]), // IDs de curso
    obrigatoria, ordem, status,
  });
};

/** questao() — item de avaliação. `correta` deve existir entre as alternativas. */
export const questao = ({ id, enunciado, alternativas = [], correta, explicacao = '', features = [] }) => {
  const ctx = `questao "${id}"`;
  exigirTexto(id, 'id', ctx);
  exigirTexto(enunciado, 'enunciado', ctx);
  exigirLista(alternativas, 'alternativas', ctx);
  if (alternativas.length < 2) erro(`${ctx}: precisa de ao menos 2 alternativas.`);
  const ids = alternativas.map(a => a.id);
  if (new Set(ids).size !== ids.length) erro(`${ctx}: alternativas com id duplicado.`);
  if (!ids.includes(correta)) erro(`${ctx}: alternativa correta "${correta}" não existe.`);
  return Object.freeze({
    id, enunciado,
    alternativas: Object.freeze(alternativas.map(a => Object.freeze({ ...a }))),
    correta, explicacao,
    features: validarFeatures(features, ctx),
  });
};

/**
 * avaliacao() — quiz de trilha/curso.
 * `notaMinima` e `tentativasMax` são configuráveis por avaliação (§19); a
 * regra de correção vive no assessmentEngine, nunca aqui.
 */
export const avaliacao = ({
  id, codigo, titulo, questoes = [], notaMinima = 80, tentativasMax = 3,
  status = STATUS_CONTEUDO.PUBLISHED,
}) => {
  const ctx = `avaliacao "${id}"`;
  exigirTexto(id, 'id', ctx);
  exigirTexto(codigo, 'codigo', ctx);
  exigirTexto(titulo, 'titulo', ctx);
  exigirLista(questoes, 'questoes', ctx);
  const ids = questoes.map(q => q.id);
  if (new Set(ids).size !== ids.length) erro(`${ctx}: questões com id duplicado.`);
  if (typeof notaMinima !== 'number' || notaMinima <= 0 || notaMinima > 100) erro(`${ctx}: notaMinima inválida.`);
  if (!Number.isInteger(tentativasMax) || tentativasMax < 1) erro(`${ctx}: tentativasMax inválido.`);
  return Object.freeze({
    tipo: 'avaliacao', id, codigo, titulo,
    questoes: Object.freeze([...questoes]),
    notaMinima, tentativasMax, status,
  });
};

/** exercicio() — prática guiada com critérios objetivos de aprovação. */
export const exercicio = ({
  id, codigo, titulo, objetivo, prerequisitos = [], tarefas = [],
  criterios = [], features = [], status = STATUS_CONTEUDO.PUBLISHED,
}) => {
  const ctx = `exercicio "${id}"`;
  exigirTexto(id, 'id', ctx);
  exigirTexto(codigo, 'codigo', ctx);
  exigirTexto(titulo, 'titulo', ctx);
  exigirTexto(objetivo, 'objetivo', ctx);
  exigirLista(tarefas, 'tarefas', ctx);
  exigirLista(criterios, 'criterios', ctx);
  return Object.freeze({
    tipo: 'exercicio', id, codigo, titulo, objetivo,
    prerequisitos: Object.freeze([...prerequisitos]),
    tarefas: Object.freeze([...tarefas]),
    criterios: Object.freeze([...criterios]),
    features: validarFeatures(features, ctx),
    status,
  });
};

export default { STATUS_CONTEUDO, TIPO_BLOCO, NIVEL, trilha, curso, modulo, aula, avaliacao, questao, exercicio };
