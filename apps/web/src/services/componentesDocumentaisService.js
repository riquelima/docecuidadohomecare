/**
 * componentesDocumentaisService.js — BIBLIOTECA CORPORATIVA DOCUMENTAL
 * (Salutis Care OS).
 *
 * Fachada de `componentes_documentais` + `componentes_documentais_versoes` —
 * espelha deliberadamente `contratoDocumentoService.js` (mesmo padrão de
 * versionamento append-only, mesma forma de `salvarNovaVersao`/
 * `restaurarVersao` exigindo resumo da alteração). Não é o motor de
 * renderização: inserir um componente no editor é responsabilidade do
 * `RichTextEditor.insertComponente()`; os placeholders que o conteúdo do
 * componente contiver são resolvidos depois, normalmente, pelo mesmo passe
 * único de `placeholderResolver.js` — nenhuma lógica de resolução vive aqui.
 *
 * PRINCÍPIO ARQUITETURAL (ver ADR-008): esta é a FONTE ÚNICA de componentes
 * reutilizáveis de toda a plataforma documental (Propostas, Contratos,
 * Aditivos, Distratos, Atas, PAD, Evoluções, Relatórios, Memorandos, RH,
 * Financeiro, Administrativo, ISA) — não apenas Contratos. `categoria_id`
 * aponta para `categorias_documento` (a mesma usada por `templates`), e
 * `tags` é json livre (mesmo padrão de `placeholder_catalog.
 * categorias_aplicaveis`).
 *
 * conteudo_html vs. conteudo_texto (preparação para IA, 2026-07-12):
 * separação conceitual deliberada entre o conteúdo RENDERIZADO (HTML, o que
 * vai pro documento) e o conteúdo INDEXÁVEL (texto puro, o que alimenta
 * busca/futura integração com a ISA/embeddings). `conteudo_texto` NUNCA é
 * editado manualmente pela UI — é sempre regenerado aqui, automaticamente,
 * a partir de `conteudo_html` (`extrairTextoDeHtml`), toda vez que o
 * conteúdo muda. A extração é literal (remove tags/normaliza espaços), não
 * semântica — não é IA de verdade ainda, só a fundação para ela.
 */
import pb from '@/lib/pocketbaseClient';
import { listaLimitada, primeiro } from '@/lib/pbClient';

const COL = 'componentes_documentais';
const COL_VERSOES = 'componentes_documentais_versoes';

export const TIPOS_COMPONENTE = [
  'clausula', 'bloco', 'secao', 'tabela', 'checklist', 'quadro',
  'assinatura', 'rodape', 'cabecalho', 'aviso', 'callout', 'cronograma',
  'quadro_financeiro', 'quadro_assistencial', 'componente_juridico',
];

export const TIPOS_COMPONENTE_LABEL = {
  clausula: 'Cláusula',
  bloco: 'Bloco',
  secao: 'Seção',
  tabela: 'Tabela',
  checklist: 'Checklist',
  quadro: 'Quadro',
  assinatura: 'Assinatura',
  rodape: 'Rodapé',
  cabecalho: 'Cabeçalho',
  aviso: 'Aviso',
  callout: 'Callout',
  cronograma: 'Cronograma',
  quadro_financeiro: 'Quadro Financeiro',
  quadro_assistencial: 'Quadro Assistencial',
  componente_juridico: 'Componente Jurídico',
};

// Prefixo do código funcional por tipo — CLA-001, TAB-015, etc. (auditoria/
// documentação/ISA/suporte/APIs futuras). Os 6 exemplificados pelo usuário
// (clausula/tabela/cabecalho/checklist/callout/rodape) + os 9 restantes
// seguindo o mesmo padrão de 3 letras.
export const PREFIXO_CODIGO_POR_TIPO = {
  clausula: 'CLA',
  tabela: 'TAB',
  cabecalho: 'HDR',
  checklist: 'CHK',
  callout: 'CAL',
  rodape: 'ROD',
  bloco: 'BLC',
  secao: 'SEC',
  quadro: 'QDR',
  assinatura: 'ASS',
  aviso: 'AVS',
  cronograma: 'CRN',
  quadro_financeiro: 'QFN',
  quadro_assistencial: 'QAS',
  componente_juridico: 'JUR',
};

// Vocabulário de `aplicavel_em` — tipos de documento da plataforma. REGRA
// OFICIAL (usuário, 2026-07-12): `aplicavel_em` nulo ou array vazio =
// disponível para TODOS os tipos, nunca oculta componente antigo por
// ausência do campo — aplicada em `listar()`, nunca no schema.
export const TIPOS_DOCUMENTO_APLICAVEL = [
  'proposta', 'contrato', 'aditivo', 'distrato', 'ata', 'pad', 'evolucao',
  'relatorio', 'memorando', 'rh', 'financeiro', 'administrativo', 'isa',
];

export const TIPOS_DOCUMENTO_APLICAVEL_LABEL = {
  proposta: 'Proposta',
  contrato: 'Contrato',
  aditivo: 'Aditivo',
  distrato: 'Distrato',
  ata: 'Ata',
  pad: 'PAD',
  evolucao: 'Evolução',
  relatorio: 'Relatório',
  memorando: 'Memorando',
  rh: 'RH',
  financeiro: 'Financeiro',
  administrativo: 'Administrativo',
  isa: 'ISA',
};

/**
 * Extração LITERAL (não semântica) de texto puro a partir de HTML — usada
 * só para indexação/busca (`conteudo_texto`), nunca para exibição. Sem
 * dependência nova: regex simples, mesmo espírito de outras normalizações
 * já existentes no projeto (ex.: `extrairPlaceholders`).
 */
export function extrairTextoDeHtml(html) {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Gera o próximo código funcional disponível para um tipo (`CLA-001`,
 * `CLA-002`, ...) — busca o maior sequencial já usado com aquele prefixo e
 * incrementa. Chamada por `criar()`; retry de colisão fica em `criar()`
 * (é lá que a gravação de fato acontece).
 */
export async function gerarCodigo(tipo) {
  const prefixo = PREFIXO_CODIGO_POR_TIPO[tipo] || 'GEN';
  const existentes = await listaLimitada(COL, 1, {
    filter: `codigo ~ "${prefixo}-"`,
    sort: '-codigo',
    $autoCancel: false,
  });
  let proximoNumero = 1;
  if (existentes.length > 0) {
    const match = /-(\d+)$/.exec(existentes[0].codigo || '');
    if (match) proximoNumero = parseInt(match[1], 10) + 1;
  }
  return `${prefixo}-${String(proximoNumero).padStart(3, '0')}`;
}

/**
 * Lista componentes ativos, com filtros opcionais — usada tanto pelo CRUD
 * admin quanto pelo painel de inserção nos editores.
 *
 * Busca textual (item 9 do pedido do usuário): código, nome, categoria,
 * tipo, tags, descrição, descrição funcional, conteúdo textual e
 * placeholders existentes (o `conteudo_texto` inclui os `{{PLACEHOLDERS}}`
 * literalmente — como é extração de texto puro do HTML, um placeholder
 * aparece nele do jeito que está escrito, então a busca por
 * `{{CONTRATO.VALOR_MENSAL}}` ou por `CONTRATO.VALOR_MENSAL` já funciona
 * sem lógica extra).
 *
 * Filtro `aplicavelEm` (tipo de documento do editor que está chamando):
 * aplicado NO CLIENTE, depois da query — regra oficial do usuário é "nulo
 * ou array vazio = aparece em todos", e validar isso com sintaxe de filtro
 * JSON do PocketBase (`:length`/`~` combinados com OR de vazio) é frágil;
 * filtrar em memória sobre um resultado já limitado (até 500 registros) é
 * seguro e simples enquanto a Biblioteca não estiver na escala de
 * "milhares" — se/quando crescer muito, isso migra pra um índice de busca
 * dedicado (ver ADR-008, seção de limitações).
 */
export async function listar({ tipo, categoriaId, busca, aplicavelEm, apenasAtivos = true } = {}) {
  const filtros = [];
  if (apenasAtivos) filtros.push('ativo = true');
  if (tipo) filtros.push(`tipo = "${tipo}"`);
  if (categoriaId) filtros.push(`categoria_id = "${categoriaId}"`);
  if (busca && busca.trim()) {
    const termo = busca.trim().replace(/"/g, '\\"');
    filtros.push(`(codigo ~ "${termo}" || nome ~ "${termo}" || descricao ~ "${termo}" || descricao_funcional ~ "${termo}" || tags ~ "${termo}" || conteudo_texto ~ "${termo}")`);
  }
  const resultado = await listaLimitada(COL, 500, {
    filter: filtros.join(' && '),
    sort: 'tipo,nome',
    expand: 'categoria_id',
    $autoCancel: false,
  });

  if (!aplicavelEm) return resultado;
  return resultado.filter((c) => {
    const lista = Array.isArray(c.aplicavel_em) ? c.aplicavel_em : [];
    return lista.length === 0 || lista.includes(aplicavelEm);
  });
}

/** Busca por ID. */
export async function buscarPorId(id) {
  return pb.collection(COL).getOne(id, { expand: 'categoria_id', $autoCancel: false });
}

/**
 * Cria um componente novo — já nasce com a Versão 1 registrada no histórico
 * (mesmo espírito de `DocumentEngine.materializarContratoDocumento`, versão
 * inicial explícita, nunca implícita).
 *
 * `codigo`: gerado automaticamente via `gerarCodigo(tipo)`, a menos que
 * `codigoManual` seja passado (edição manual por admin, item 2 do pedido do
 * usuário). Em caso de colisão do índice único (condição de corrida — dois
 * usuários criando componentes do mesmo tipo ao mesmo tempo), retry
 * automático incrementando o sequencial, até 3 tentativas.
 *
 * `conteudo_texto`: sempre gerado aqui via `extrairTextoDeHtml`, nunca
 * aceito como parâmetro — não existe duplicação manual (pedido explícito
 * do usuário).
 */
export async function criar({
  nome, tipo, categoriaId, tags, conteudoHtml, descricao, operadorId,
  codigoManual, descricaoFuncional, aplicavelEm, obrigatorio, dependsOn,
  versaoMinimaTemplate, versaoMaximaTemplate,
}) {
  if (!nome || !nome.trim()) throw new Error('Informe o nome do componente.');
  if (!TIPOS_COMPONENTE.includes(tipo)) throw new Error(`Tipo de componente inválido: ${tipo}`);
  if (!conteudoHtml || !conteudoHtml.trim()) throw new Error('O componente precisa ter conteúdo.');

  const agora = new Date().toISOString();
  const dadosBase = {
    nome: nome.trim(),
    tipo,
    categoria_id: categoriaId || null,
    tags: tags || [],
    descricao: descricao || '',
    descricao_funcional: descricaoFuncional || '',
    conteudo_html: conteudoHtml,
    conteudo_texto: extrairTextoDeHtml(conteudoHtml),
    aplicavel_em: aplicavelEm || [],
    obrigatorio: !!obrigatorio,
    depends_on: dependsOn || [],
    versao_minima_template: versaoMinimaTemplate || null,
    versao_maxima_template: versaoMaximaTemplate || null,
    ativo: true,
    versao_atual: 1,
    origem_execucao: 'manual',
    executado_por: operadorId,
    executado_em: agora,
  };

  let criado = null;
  let ultimoErro = null;
  const MAX_TENTATIVAS = 3;
  for (let tentativa = 0; tentativa < MAX_TENTATIVAS && !criado; tentativa++) {
    const codigo = codigoManual && tentativa === 0 ? codigoManual : await gerarCodigo(tipo);
    try {
      criado = await pb.collection(COL).create({ ...dadosBase, codigo }, { $autoCancel: false });
    } catch (e) {
      ultimoErro = e;
      // Colisão de índice único de código — se foi manual, não insiste sozinho
      // (o usuário precisa escolher outro); se foi automático, tenta de novo.
      const ehColisao = e?.status === 400 && /codigo/i.test(JSON.stringify(e?.data || {}));
      if (codigoManual && tentativa === 0) {
        throw new Error(`O código "${codigoManual}" já está em uso — escolha outro ou deixe em branco para gerar automaticamente.`);
      }
      if (!ehColisao) throw e;
    }
  }
  if (!criado) throw ultimoErro || new Error('Não foi possível gerar um código único para o componente — tente novamente.');

  await pb.collection(COL_VERSOES).create({
    componente_id: criado.id,
    versao: 1,
    conteudo_html: conteudoHtml,
    resumo_alteracao: 'Criação do componente',
    autor: operadorId,
    origem_execucao: 'manual',
    executado_por: operadorId,
    executado_em: agora,
  }, { $autoCancel: false });

  return criado;
}

/**
 * Atualiza metadados (nome/tipo/categoria/tags/descrição/ativo + os novos
 * campos da Biblioteca Corporativa) — não cria versão nova. `codigo` só
 * deve ser passado quando um admin está editando manualmente (validação de
 * papel fica na camada de UI, aqui só propaga e traduz erro de unicidade).
 */
export async function atualizarMetadados(componenteId, {
  nome, tipo, categoriaId, tags, descricao, ativo,
  codigo, descricaoFuncional, aplicavelEm, obrigatorio, dependsOn,
  versaoMinimaTemplate, versaoMaximaTemplate,
}) {
  const dados = {};
  if (nome !== undefined) dados.nome = nome;
  if (tipo !== undefined) dados.tipo = tipo;
  if (categoriaId !== undefined) dados.categoria_id = categoriaId || null;
  if (tags !== undefined) dados.tags = tags;
  if (descricao !== undefined) dados.descricao = descricao;
  if (ativo !== undefined) dados.ativo = ativo;
  if (codigo !== undefined) dados.codigo = codigo;
  if (descricaoFuncional !== undefined) dados.descricao_funcional = descricaoFuncional;
  if (aplicavelEm !== undefined) dados.aplicavel_em = aplicavelEm;
  if (obrigatorio !== undefined) dados.obrigatorio = obrigatorio;
  if (dependsOn !== undefined) dados.depends_on = dependsOn;
  if (versaoMinimaTemplate !== undefined) dados.versao_minima_template = versaoMinimaTemplate || null;
  if (versaoMaximaTemplate !== undefined) dados.versao_maxima_template = versaoMaximaTemplate || null;

  try {
    return await pb.collection(COL).update(componenteId, dados, { $autoCancel: false });
  } catch (e) {
    if (codigo !== undefined && e?.status === 400 && /codigo/i.test(JSON.stringify(e?.data || {}))) {
      throw new Error(`O código "${codigo}" já está em uso por outro componente.`);
    }
    throw e;
  }
}

/**
 * Busca os componentes listados em `depends_on` — só para exibição/
 * sugestão no painel de inserção (item 5 do pedido do usuário: NÃO bloqueia
 * inserção, NÃO valida ciclos nesta fase).
 */
export async function buscarDependencias(componente) {
  const ids = Array.isArray(componente?.depends_on) ? componente.depends_on : [];
  if (ids.length === 0) return [];
  const resultados = await Promise.all(ids.map((id) => buscarPorId(id).catch(() => null)));
  return resultados.filter(Boolean);
}

/** Lista as versões de um componente, mais recente primeiro. */
export async function buscarVersoes(componenteId) {
  return listaLimitada(COL_VERSOES, 200, {
    filter: `componente_id = "${componenteId}"`,
    sort: '-versao',
    $autoCancel: false,
  });
}

/** Busca uma versão específica. */
export async function buscarVersao(componenteId, versao) {
  return primeiro(COL_VERSOES, {
    filter: `componente_id = "${componenteId}" && versao = ${Number(versao)}`,
    $autoCancel: false,
  });
}

/**
 * Salva uma edição de conteúdo como nova versão — nunca sobrescreve a
 * versão anterior. `resumoAlteracao` é obrigatório (defesa em profundidade,
 * mesmo padrão de `contratoDocumentoService.salvarNovaVersao`).
 */
export async function salvarNovaVersao(componenteId, { conteudoHtml, resumoAlteracao, operadorId }) {
  const atual = await buscarPorId(componenteId);
  if (!resumoAlteracao || !resumoAlteracao.trim()) {
    throw new Error('Informe um resumo da alteração antes de salvar (ex.: "Ajuste de texto", "Correção jurídica").');
  }

  const proximaVersao = (atual.versao_atual || 1) + 1;
  const agora = new Date().toISOString();

  await pb.collection(COL_VERSOES).create({
    componente_id: componenteId,
    versao: proximaVersao,
    conteudo_html: conteudoHtml,
    resumo_alteracao: resumoAlteracao.trim(),
    autor: operadorId,
    origem_execucao: 'manual',
    executado_por: operadorId,
    executado_em: agora,
  }, { $autoCancel: false });

  return pb.collection(COL).update(componenteId, {
    conteudo_html: conteudoHtml,
    conteudo_texto: extrairTextoDeHtml(conteudoHtml),
    versao_atual: proximaVersao,
    executado_por: operadorId,
    executado_em: agora,
  }, { $autoCancel: false });
}

/**
 * Restaura uma versão anterior — cria uma nova versão cujo conteúdo é cópia
 * da versão-alvo (nunca sobrescreve o histórico), mesmo padrão de
 * `contratoDocumentoService.restaurarVersao`.
 */
export async function restaurarVersao(componenteId, versaoAlvo, operadorId) {
  const versao = await buscarVersao(componenteId, versaoAlvo);
  if (!versao) {
    throw new Error(`Versão ${versaoAlvo} não encontrada.`);
  }
  return salvarNovaVersao(componenteId, {
    conteudoHtml: versao.conteudo_html,
    resumoAlteracao: `Restaurada versão ${versaoAlvo}`,
    operadorId,
  });
}

/** Ativa/desativa um componente (soft — não remove do histórico nem de contratos que já o usam). */
export async function alternarAtivo(componenteId, ativo) {
  return pb.collection(COL).update(componenteId, { ativo }, { $autoCancel: false });
}
