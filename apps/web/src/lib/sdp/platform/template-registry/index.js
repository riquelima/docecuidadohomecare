/**
 * SDP · Template Registry — registro, versionamento, categorização e
 * autorização de templates (09_TEMPLATE_REGISTRY.md · B8)
 *
 * Cláusulas: SC-ARQ-01 (Registry como módulo de plataforma) · SC-ARQ-03/CT-07
 * (árvore semântica é o registro canônico — nunca HTML) · CT-09
 * (snapshot-antes-de-update) · SC-DS-01/CT-01 (template sem CSS — herdado da
 * validação estrutural do B1) · SC-DS-05/CT-08 (integridade pós-escrita).
 *
 * O Registry NUNCA renderiza (Render Engine) nem resolve placeholders
 * (Placeholder Engine) — apenas registra, localiza e valida (09 §1/§5).
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via Document
 * API (`sdp/index.js`, SC-ARQ-02 · CT-04). Import direto externo é violação.
 */
import { DDS_VERSION } from '../../version.js';
import { ERR, falhar } from '../../engine/document-api/error-codes.js';
import { validarArvoreOuFalhar } from '../../engine/validation/index.js';
import { VERSOES_COMPONENTES } from '../../dds/component-library/index.js';
import { RE_PLACEHOLDER_OCORRENCIA, chaveCatalogo } from '../../engine/placeholder/caminho.js';
import { criarStoreEmMemoria } from './store-memoria.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Template Registry',
  camada: 'platform',
  especificacao: '09_TEMPLATE_REGISTRY.md',
  implementadoEm: 'B8',
  implementado: true,
});

export const ESTADOS = Object.freeze(['rascunho', 'publicado', 'arquivado']);
export const ACOES_PERMISSAO = Object.freeze(['visualizar', 'editar', 'gerar', 'publicar']);

/* ═══════════════════════ manifesto (09 §2) ══════════════════════════════ */

/** Nomes de tipo de nó usados na árvore (exclui a raiz `Document`) → versão via Component Library (SC-CMP-06). */
export function manifestoComponentes(arvore) {
  const tipos = new Set();
  (function visitar(nos) {
    for (const no of nos ?? []) {
      if (no?.tipo && no.tipo !== 'Document') tipos.add(no.tipo);
      if (Array.isArray(no?.filhos)) visitar(no.filhos);
    }
  })(arvore?.filhos);
  return [...tipos].sort().map((nome) => Object.freeze({ nome, versao: VERSOES_COMPONENTES[nome] ?? null }));
}

function varrerStrings(valor, visitar) {
  if (typeof valor === 'string') { visitar(valor); return; }
  if (Array.isArray(valor)) { valor.forEach((v) => varrerStrings(v, visitar)); return; }
  if (valor && typeof valor === 'object') { for (const v of Object.values(valor)) varrerStrings(v, visitar); }
}

/** Placeholders `{{namespace.campo...}}` referenciados na árvore, normalizados para a chave de catálogo (10 §2). */
export function manifestoPlaceholders(arvore) {
  const chaves = new Set();
  (function visitar(nos) {
    for (const no of nos ?? []) {
      varrerStrings(no?.props ?? {}, (texto) => {
        for (const m of texto.matchAll(RE_PLACEHOLDER_OCORRENCIA)) chaves.add(chaveCatalogo(m[1]));
      });
      if (Array.isArray(no?.filhos)) visitar(no.filhos);
    }
  })(arvore?.filhos);
  return [...chaves].sort().map((chave) => {
    const [namespace, campo] = chave.split('.');
    return Object.freeze({ namespace, campo, chave });
  });
}

function validarPlaceholdersContraCatalogo(manifestoPh, catalogo) {
  if (!catalogo) return; // catálogo opcional (09 §3.3 exige validação "no registro" — o chamador da fachada sempre fornece um; uso interno/testes tolera ausência, mesmo padrão do B5)
  for (const { chave } of manifestoPh) {
    if (!catalogo.possui(chave)) {
      falhar(ERR.PLACEHOLDER_DESCONHECIDO, `template referencia placeholder fora do catálogo: {{${chave}}}`, { chave });
    }
  }
}

/* ═══════════════════════ integridade estrutural (comparação profunda) ═══ */

function iguais(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return a === b;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => iguais(v, b[i]));
  }
  if (typeof a === 'object') {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    return ka.length === kb.length && ka.every((k, i) => k === kb[i]) && ka.every((k) => iguais(a[k], b[k]));
  }
  return false;
}

/* ═══════════════════════ validações comuns ═══════════════════════════════ */

function validarDefinicao(definicao) {
  const { codigo, nome, categoria, arvore, permissoes = {}, autor = null } = definicao ?? {};
  if (typeof codigo !== 'string' || codigo.trim() === '') falhar(ERR.PROP_INVALIDA, 'registrarTemplate exige "codigo" não vazio');
  if (typeof nome !== 'string' || nome.trim() === '') falhar(ERR.PROP_INVALIDA, 'registrarTemplate exige "nome" não vazio');
  if (typeof categoria !== 'string' || categoria.trim() === '') falhar(ERR.PROP_INVALIDA, 'registrarTemplate exige "categoria" não vazia');
  validarArvoreOuFalhar(arvore); // 04 §7 completo — inclui varredura de conteúdo proibido (CT-01/02/03) e sintaxe de placeholder
  return { codigo, nome, categoria, arvore, permissoes, autor };
}

function checarVersaoDDS(arvore) {
  const versaoArvore = arvore?.meta?.versaoDDS ?? null;
  if (versaoArvore !== DDS_VERSION) {
    falhar(ERR.TEMPLATE_VERSAO_DDS, `árvore construída contra DDS v${versaoArvore ?? 'desconhecida'} — Registry exige v${DDS_VERSION} (09 §2)`, { versaoArvore, versaoRegistry: DDS_VERSION });
  }
}

function normalizarPermissoes(permissoes) {
  const normalizado = {};
  for (const acao of ACOES_PERMISSAO) normalizado[acao] = Array.isArray(permissoes?.[acao]) ? [...permissoes[acao]] : [];
  return Object.freeze(normalizado);
}

/**
 * Checagem de permissão fail-closed QUANDO um papel é informado. Sem `papel`
 * em `opcoes`, a checagem é delegada ao chamador (a fachada da Document API
 * é quem decide se exige papel — decisão registrada no B8: o Registry é
 * módulo interno e não impõe autenticação, só autorização quando solicitada).
 */
function checarPermissao(registro, acao, opcoes = {}) {
  const { papel } = opcoes;
  if (papel === undefined || papel === null) return;
  const permitidos = registro.permissoes?.[acao] ?? [];
  if (!permitidos.includes(papel)) {
    falhar(ERR.PERMISSAO_NEGADA, `papel "${papel}" sem permissão "${acao}" para o template "${registro.id}"`, { papel, acao, templateId: registro.id });
  }
}

function resumoDe(r) {
  return Object.freeze({ id: r.id, codigo: r.codigo, nome: r.nome, categoria: r.categoria, estado: r.estado, versaoAtual: r.versaoAtual, versaoDDS: r.versaoDDS });
}

/* ═══════════════════════ fábrica do Registry ═════════════════════════════ */

/**
 * Cria uma instância do Template Registry sobre uma porta de persistência
 * injetável (padrão: store em memória — `store-memoria.js`). Cada instância
 * é isolada — sem estado global implícito compartilhado entre chamadas
 * (a fachada da Document API mantém UMA instância padrão; testes criam a
 * sua própria para isolamento total).
 */
export function criarTemplateRegistry(opcoes = {}) {
  const store = opcoes.store ?? criarStoreEmMemoria();

  /** CT-08 — integridade pós-escrita em uma INSERÇÃO nova: relê e compara; diverge → reverte (remove) e falha. */
  function inserirComIntegridade(id, registro) {
    store.inserir(id, registro);
    const relido = store.obter(id);
    if (!iguais(relido, registro)) {
      store.remover(id);
      falhar(ERR.INTEGRIDADE_POS_ESCRITA, `divergência pós-escrita no registro do template "${id}" — escrita revertida (fail-closed, SC-DS-05)`, { id });
    }
    return relido;
  }

  /** CT-08 — integridade pós-escrita em uma ATUALIZAÇÃO: relê e compara; diverge → restaura o registro anterior e falha. */
  function atualizarComIntegridade(id, registroAnterior, registroNovo) {
    store.atualizar(id, registroNovo);
    const relido = store.obter(id);
    if (!iguais(relido, registroNovo)) {
      store.atualizar(id, registroAnterior);
      falhar(ERR.INTEGRIDADE_POS_ESCRITA, `divergência pós-escrita na atualização do template "${id}" — revertido para a versão anterior (fail-closed, SC-DS-05)`, { id });
    }
    return relido;
  }

  function obterOuFalhar(id) {
    const registro = store.obter(id);
    if (!registro) falhar(ERR.TEMPLATE_NAO_ENCONTRADO, `template não encontrado: ${id}`, { id });
    return registro;
  }

  /** 09 §3.1-3.3: valida, monta manifesto, cria em estado `rascunho` v1, grava com integridade. */
  function registrar(definicao, opcoesOp = {}) {
    const dados = validarDefinicao(definicao);
    checarVersaoDDS(dados.arvore);
    const componentes = manifestoComponentes(dados.arvore);
    const placeholders = manifestoPlaceholders(dados.arvore);
    validarPlaceholdersContraCatalogo(placeholders, opcoesOp.catalogo);

    const id = opcoesOp.id ?? `tpl_${dados.codigo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}_${crypto.randomUUID()}`;
    if (store.obter(id)) falhar(ERR.PROP_INVALIDA, `já existe template registrado com id "${id}"`, { id });

    const agora = new Date().toISOString();
    const entradaHistorico = Object.freeze({ versao: 1, arvore: dados.arvore, motivo: 'registro inicial', autor: dados.autor, data: agora });
    const registro = {
      id, codigo: dados.codigo, nome: dados.nome, categoria: dados.categoria,
      estado: 'rascunho', versaoAtual: 1, versaoDDS: DDS_VERSION,
      arvore: dados.arvore, componentes, placeholders,
      permissoes: normalizarPermissoes(dados.permissoes),
      autor: dados.autor, criadoEm: agora, atualizadoEm: agora,
      historico: [entradaHistorico],
    };
    return inserirComIntegridade(id, registro);
  }

  /** 09 §3.1/§3.4: CT-09 (snapshot ANTES de update) + nova versão + integridade pós-escrita. */
  function atualizar(id, definicaoParcial = {}, opcoesOp = {}) {
    const atual = obterOuFalhar(id);
    checarPermissao(atual, 'editar', opcoesOp);
    if (atual.estado === 'arquivado') {
      falhar(ERR.TEMPLATE_ESTADO_INVALIDO, `template "${id}" arquivado não aceita edição (09 §3.4)`, { id, estado: atual.estado });
    }

    const novaArvore = definicaoParcial.arvore ?? atual.arvore;
    if (definicaoParcial.arvore) {
      validarArvoreOuFalhar(novaArvore);
      checarVersaoDDS(novaArvore);
    }
    const componentes = manifestoComponentes(novaArvore);
    const placeholders = manifestoPlaceholders(novaArvore);
    validarPlaceholdersContraCatalogo(placeholders, opcoesOp.catalogo);

    const agora = new Date().toISOString();
    const novaVersao = atual.versaoAtual + 1;
    // ADR-013 (Modelo A — histórico = todas as versões publicadas): a
    // entrada descreve a versão NOVA sendo criada agora (número + árvore),
    // nunca a versão antiga sendo retirada — `registrar()` já grava a
    // entrada da v1 na criação; repetir `atual.versaoAtual` aqui duplicava
    // `historico[].versao`.
    const snapshotEntrada = Object.freeze({
      versao: novaVersao, arvore: novaArvore, motivo: opcoesOp.motivo ?? definicaoParcial.motivo ?? null,
      autor: opcoesOp.autor ?? atual.autor, data: agora,
    });
    // CT-09 — PASSO ISOLADO, ANTES de qualquer escrita sobre o registro vivo.
    // Se o store falhar aqui, a exceção propaga e NADA abaixo executa
    // (fail-closed — invariante herdado do templatesService legado).
    store.snapshot(id, snapshotEntrada);

    const novoRegistro = {
      ...atual,
      nome: definicaoParcial.nome ?? atual.nome,
      categoria: definicaoParcial.categoria ?? atual.categoria,
      arvore: novaArvore,
      componentes, placeholders,
      versaoAtual: novaVersao,
      // Editar um template PUBLICADO nunca sobrescreve a versão publicada em
      // uso — a edição volta a rascunho; precisa de nova publicação (09 §2).
      estado: atual.estado === 'publicado' ? 'rascunho' : atual.estado,
      atualizadoEm: agora,
      historico: [...atual.historico, snapshotEntrada],
    };
    return atualizarComIntegridade(id, atual, novoRegistro);
  }

  /** `rascunho → publicado` — revalida antes de publicar (09 §3.4); idempotente se já publicado. */
  function publicar(id, opcoesOp = {}) {
    const atual = obterOuFalhar(id);
    checarPermissao(atual, 'publicar', opcoesOp);
    if (atual.estado === 'arquivado') {
      falhar(ERR.TEMPLATE_ESTADO_INVALIDO, `template "${id}" arquivado não pode ser publicado`, { id, estado: atual.estado });
    }
    if (atual.estado === 'publicado') return atual;
    validarArvoreOuFalhar(atual.arvore);
    const novoRegistro = { ...atual, estado: 'publicado', atualizadoEm: new Date().toISOString() };
    return atualizarComIntegridade(id, atual, novoRegistro);
  }

  /** `rascunho|publicado → arquivado` — preserva histórico integralmente; idempotente. */
  function arquivar(id, opcoesOp = {}) {
    const atual = obterOuFalhar(id);
    checarPermissao(atual, 'publicar', opcoesOp);
    if (atual.estado === 'arquivado') return atual;
    const novoRegistro = { ...atual, estado: 'arquivado', atualizadoEm: new Date().toISOString() };
    return atualizarComIntegridade(id, atual, novoRegistro);
  }

  function obter(id, opcoesOp = {}) {
    const registro = obterOuFalhar(id);
    checarPermissao(registro, 'visualizar', opcoesOp);
    return registro;
  }

  function listar(filtro = {}) {
    const { estado, categoria, papel } = filtro;
    return store.listar()
      .filter((r) => (estado ? r.estado === estado : true))
      .filter((r) => (categoria ? r.categoria === categoria : true))
      .filter((r) => {
        if (papel === undefined || papel === null) return true;
        const permitidos = r.permissoes?.visualizar ?? [];
        return permitidos.length === 0 || permitidos.includes(papel);
      })
      .map(resumoDe);
  }

  function historico(id) {
    return obterOuFalhar(id).historico;
  }

  /** G-AR11 — mecanismo de consulta de impacto (10 §2.1): templates PUBLICADOS que referenciam a chave. */
  function templatesQueReferenciam(chave) {
    return store.listar()
      .filter((r) => r.estado === 'publicado')
      .filter((r) => (r.placeholders ?? []).some((p) => p.chave === chave))
      .map((r) => Object.freeze({ id: r.id, codigo: r.codigo, versaoAtual: r.versaoAtual }));
  }

  return Object.freeze({
    registrar, atualizar, publicar, arquivar, obter, listar, historico, templatesQueReferenciam,
  });
}

/** Instância padrão consumida pela fachada (`engine/document-api/index.js`) — store em memória (09 §1, wiring real fora do escopo do B8). */
export const templateRegistry = criarTemplateRegistry();