/**
 * anexosService.js — API única do módulo de Anexos (DMS)
 *
 * Consolidação Documentos/Anexos — Fase 1 (Fundação), 2026-07-23.
 *
 * Camada de orquestração acima de `documentosArquivosService.js` (collection
 * `documentos_arquivos`) e `documentoVinculosService.js` (collection
 * `documento_vinculos`) — não substitui nenhuma das duas, apenas unifica o
 * fluxo de leitura/escrita de anexos para as 12 entidades suportadas em um
 * único ponto de entrada, com um registro central (`ENTIDADES_ANEXAVEIS`)
 * descrevendo cada entidade de forma genérica (nunca por nome hardcoded).
 *
 * Modelo de vínculo (decisão arquitetural aprovada, 2026-07-23 — estender
 * `documento_vinculos` em vez de redesenhar `documentos_arquivos`):
 *   - TODA criação de anexo grava um vínculo em `documento_vinculos`
 *     (entidade_colecao/entidade_id) — este é o caminho universal, válido
 *     para as 12 entidades.
 *   - Para as 3 entidades que já tinham relation fixa em `documentos_arquivos`
 *     desde a migration 060 (pacientes → paciente_id, cuidadoras →
 *     profissional_id, contratos → contrato_id), o campo legado também é
 *     preenchido — mantém 100% de compatibilidade com telas existentes que
 *     ainda leem esses campos diretamente (ex.: tabela de
 *     DocumentCenterAnexosPage.jsx), sem duplicar armazenamento de arquivo
 *     nem regra de negócio nova.
 *   - Nenhuma tela nova é criada aqui — este arquivo é só a camada de
 *     serviço; UI (modal "Novo Anexo", colunas/filtros de "Tipo de vínculo"
 *     e "Registro", ação "Gerenciar Anexos" nos demais módulos) é escopo das
 *     Fases 2 e 4, já definidas pelo usuário.
 *
 * RBAC: nenhuma decisão de permissão é tomada aqui — é 100% responsabilidade
 * do PocketBase (migration 166). Esta camada nunca contorna list/view/create/
 * update/deleteRule.
 */

import * as arquivosSvc from '@/services/documentosArquivosService';
import * as vinculosSvc from '@/services/documentoVinculosService';
import { listaLimitada } from '@/lib/pbClient';

// ─── Registro central das 12 entidades suportadas ────────────────────────────
// Cada entrada descreve: label (UI), colecao (PocketBase), montarFiltro
// (busca por termo — nunca assume que a entidade tem campo "nome"),
// montarLabel (como exibir um registro no autocomplete/coluna "Registro") e,
// quando necessário, expand (relations que precisam ser resolvidas para
// montar o label, ex.: paciente de um Atendimento).
//
// IMPORTANTE: as chaves deste objeto DEVEM permanecer idênticas (mesmo
// conjunto, mesmos nomes) a `ENTIDADE_COLECOES` em documentoVinculosService.js
// — validado em anexosService.test.js.
export const ENTIDADES_ANEXAVEIS = Object.freeze({
  cuidadoras: {
    label: 'Profissionais',
    colecao: 'cuidadoras',
    montarFiltro: (termo) => (termo ? 'nome ~ {:termo}' : ''),
    montarLabel: (r) => r.nome || r.id,
    sort: 'nome',
  },
  pacientes: {
    label: 'Pacientes',
    colecao: 'pacientes',
    montarFiltro: (termo) => (termo ? 'nome ~ {:termo}' : ''),
    montarLabel: (r) => r.nome || r.id,
    sort: 'nome',
  },
  leads: {
    label: 'Leads',
    colecao: 'leads',
    montarFiltro: (termo) => (termo ? 'nome ~ {:termo}' : ''),
    montarLabel: (r) => r.nome || r.id,
    sort: 'nome',
  },
  propostas: {
    label: 'Propostas',
    colecao: 'propostas',
    montarFiltro: (termo) => (termo ? 'numero_proposta ~ {:termo} || paciente ~ {:termo}' : ''),
    montarLabel: (r) => `Proposta ${r.numero_proposta || r.id}${r.paciente ? ' — ' + r.paciente : ''}`,
    sort: '-created',
  },
  contratos: {
    label: 'Contratos',
    colecao: 'contratos',
    expand: 'paciente_id',
    montarFiltro: (termo) => (termo ? 'numero ~ {:termo} || paciente_id.nome ~ {:termo}' : ''),
    montarLabel: (r) => `Contrato ${r.numero || r.id}${r.expand?.paciente_id?.nome ? ' — ' + r.expand.paciente_id.nome : ''}`,
    sort: '-created',
  },
  clientes: {
    label: 'Empresas / Clientes',
    colecao: 'clientes',
    montarFiltro: (termo) => (termo ? 'nome ~ {:termo}' : ''),
    montarLabel: (r) => r.nome || r.id,
    sort: 'nome',
  },
  atendimentos: {
    label: 'Escalas',
    colecao: 'atendimentos',
    expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
    montarFiltro: (termo) => (termo ? 'paciente_id.nome ~ {:termo}' : ''),
    montarLabel: (r) => {
      const data = r.data ? new Date(r.data).toLocaleDateString('pt-BR') : r.id;
      const paciente = r.expand?.paciente_id?.nome;
      return paciente ? `${data} — ${paciente}` : data;
    },
    sort: '-data',
  },
  planos_assistenciais: {
    label: 'PAD',
    colecao: 'planos_assistenciais',
    expand: 'paciente_id',
    montarFiltro: (termo) => (termo ? 'paciente_id.nome ~ {:termo}' : ''),
    montarLabel: (r) => {
      const paciente = r.expand?.paciente_id?.nome;
      return `PAD v${r.versao || 1}${paciente ? ' — ' + paciente : ''}`;
    },
    sort: '-created',
  },
  documentos_gerados: {
    label: 'Documentos (SDP)',
    colecao: 'documentos_gerados',
    montarFiltro: (termo) => (termo ? 'titulo ~ {:termo}' : ''),
    montarLabel: (r) => r.titulo || r.id,
    sort: '-created',
  },
  recebimentos_clientes: {
    label: 'Recebimentos',
    colecao: 'recebimentos_clientes',
    expand: 'paciente_id',
    montarFiltro: (termo) => (termo ? 'paciente_id.nome ~ {:termo} || descricao ~ {:termo}' : ''),
    montarLabel: (r) => {
      const paciente = r.expand?.paciente_id?.nome;
      return `Recebimento ${r.mes || ''}${paciente ? ' — ' + paciente : ''}`.trim();
    },
    sort: '-created',
  },
  pagamentos_cuidadoras: {
    label: 'Pagamentos',
    colecao: 'pagamentos_cuidadoras',
    expand: 'cuidadora_id',
    montarFiltro: (termo) => (termo ? 'cuidadora_id.nome ~ {:termo}' : ''),
    montarLabel: (r) => {
      const cuidadora = r.expand?.cuidadora_id?.nome;
      return `Pagamento ${r.mes || ''}${cuidadora ? ' — ' + cuidadora : ''}`.trim();
    },
    sort: '-created',
  },
  users: {
    label: 'Usuários',
    colecao: 'users',
    montarFiltro: (termo) => (termo ? 'name ~ {:termo} || email ~ {:termo}' : ''),
    montarLabel: (r) => r.name || r.email || r.id,
    sort: 'name',
  },
});

// Entidades que já têm relation fixa e dedicada em `documentos_arquivos`
// desde a migration 060 — dual-write por compatibilidade (ver header).
const CAMPO_RELACAO_LEGADO = Object.freeze({
  pacientes: 'paciente_id',
  cuidadoras: 'profissional_id',
  contratos: 'contrato_id',
});

function validarEntidade(entidadeColecao) {
  if (!ENTIDADES_ANEXAVEIS[entidadeColecao]) {
    throw new Error(
      `Tipo de vínculo inválido: "${entidadeColecao}". Valores aceitos: ${Object.keys(ENTIDADES_ANEXAVEIS).join(', ')}`
    );
  }
}

/** Lista os tipos de vínculo disponíveis (para popular o select "Tipo de vínculo" — Fase 2). */
export function listarTiposDeVinculo() {
  return Object.entries(ENTIDADES_ANEXAVEIS).map(([value, cfg]) => ({ value, label: cfg.label }));
}

/**
 * Busca registros de uma entidade para o autocomplete "Registro" (Fase 2).
 * Genérico — nunca assume que a entidade tem campo "nome" (usa a receita de
 * busca/label declarada no registro de cada entidade).
 */
export async function buscarRegistrosParaVinculo(entidadeColecao, termo = '', limite = 20) {
  validarEntidade(entidadeColecao);
  const entidade = ENTIDADES_ANEXAVEIS[entidadeColecao];
  const filtro = entidade.montarFiltro(termo);
  const registros = await listaLimitada(entidade.colecao, limite, {
    ...(filtro ? { filter: filtro, params: { termo } } : {}),
    ...(entidade.expand ? { expand: entidade.expand } : {}),
    sort: entidade.sort || '-created',
    $autoCancel: false,
  });
  return registros.map((r) => ({ id: r.id, label: entidade.montarLabel(r), raw: r }));
}

/**
 * Cria um anexo já vinculado a uma entidade. Sempre grava em
 * `documento_vinculos` (caminho universal); adicionalmente preenche o campo
 * de relation legado quando a entidade for uma das 3 que já tinham relation
 * fixa (compatibilidade — ver header). Reverte o anexo criado se o vínculo
 * falhar (nunca deixa um anexo órfão sem vínculo).
 *
 * @param {object} params
 * @param {string} params.entidadeColecao - um dos valores de ENTIDADES_ANEXAVEIS
 * @param {string} params.entidadeId
 * @param {object} params.dadosArquivo - demais campos de documentos_arquivos (tipo_documento, titulo, arquivo, data_validade, observacoes, ...)
 */
export async function criarAnexo({ entidadeColecao, entidadeId, ...dadosArquivo }) {
  validarEntidade(entidadeColecao);
  if (!entidadeId) {
    throw new Error('entidadeId é obrigatório para criar um anexo.');
  }

  const payload = { ...dadosArquivo, status: dadosArquivo.status || 'rascunho', versao: dadosArquivo.versao || 1 };
  const campoLegado = CAMPO_RELACAO_LEGADO[entidadeColecao];
  if (campoLegado) payload[campoLegado] = entidadeId;

  const anexo = await arquivosSvc.criar(payload);

  let vinculo;
  try {
    vinculo = await vinculosSvc.criar({
      documento_colecao: 'documentos_arquivos',
      documento_id: anexo.id,
      entidade_colecao: entidadeColecao,
      entidade_id: entidadeId,
    });
  } catch (err) {
    console.error('[anexosService] Falha ao gravar vínculo — revertendo anexo criado:', err);
    await arquivosSvc.deletar(anexo.id).catch(() => {});
    throw err;
  }

  return { anexo, vinculo };
}

/**
 * Lista anexos de uma entidade. Usa o caminho rápido (relation fixa) para as
 * 3 entidades legadas e o caminho genérico (via documento_vinculos) para as
 * demais 9 — a chamada é idêntica para qualquer uma das 12 entidades, o que
 * é o que viabiliza a ação única "Gerenciar Anexos" da Fase 4.
 */
export async function listarAnexosPorEntidade(entidadeColecao, entidadeId, opcoes = {}) {
  validarEntidade(entidadeColecao);
  const { page = 1, perPage = 20, ...resto } = opcoes;

  const campoLegado = CAMPO_RELACAO_LEGADO[entidadeColecao];
  if (campoLegado) {
    return arquivosSvc.listarPaginado(page, perPage, {
      filter: `${campoLegado} = "${entidadeId}"`,
      sort: '-created',
      expand: 'paciente_id,profissional_id,contrato_id,criado_por',
      ...resto,
    });
  }

  const vinculos = await vinculosSvc.listarPorEntidade(entidadeColecao, entidadeId);
  const idsArquivos = vinculos
    .filter((v) => v.documento_colecao === 'documentos_arquivos')
    .map((v) => v.documento_id);

  if (!idsArquivos.length) {
    return { dados: [], paginacao: { page: 1, perPage, totalItems: 0, totalPages: 1 } };
  }

  const filtroIds = idsArquivos.map((id) => `id = "${id}"`).join(' || ');
  return arquivosSvc.listarPaginado(page, perPage, {
    filter: filtroIds,
    sort: '-created',
    expand: 'criado_por',
    ...resto,
  });
}

/** Exclui um anexo e todos os seus vínculos genéricos (mesmo comportamento de useDocumentosArquivos.deleteArquivo). */
export async function excluirAnexo(id) {
  await vinculosSvc.deletarPorDocumento('documentos_arquivos', id);
  await arquivosSvc.deletar(id);
}

/** Monta a URL de deep-link para "Gerenciar Anexos" (Fase 4) — Documentos → Anexos pré-filtrado. */
export function montarLinkGerenciarAnexos(entidadeColecao, entidadeId) {
  validarEntidade(entidadeColecao);
  const params = new URLSearchParams({ entidadeColecao, entidadeId });
  return `/documentos-central/anexos?${params.toString()}`;
}

// Campo de nome usado no filtro de dot-notation (`${campoLegado}.${campo} ~
// "termo"`) para as 3 entidades legadas — só para o filtro "Registro" da
// listagem (Fase 2); a busca do autocomplete "Registro" do modal usa
// `montarFiltro` de cada entidade (mais completa, cobre mais de um campo).
const CAMPO_NOME_LEGADO = Object.freeze({
  pacientes: 'nome',
  cuidadoras: 'nome',
  contratos: 'numero',
});

/** Sentinela retornada quando a busca por "Registro" não encontra nenhum registro — o chamador deve tratar como lista vazia sem consultar o banco. */
export const FILTRO_SEM_RESULTADO = '__nenhum__';

/**
 * Monta o `filter` de `documentos_arquivos` para a combinação "Tipo de
 * vínculo" + "Registro" da listagem (Fase 2 — Módulo Anexos). Funciona
 * identicamente para as 12 entidades: caminho rápido (relation legada) para
 * as 3 de sempre, caminho genérico (via documento_vinculos) para as demais 9.
 *
 * @param {string} entidadeColecao
 * @param {string} [termoRegistro] - texto do filtro "Registro"; vazio = todos os registros do tipo
 * @returns {Promise<string>} filter pronto para usar em documentos_arquivos, ou FILTRO_SEM_RESULTADO
 */
export async function montarFiltroAnexosPorVinculo(entidadeColecao, termoRegistro = '') {
  validarEntidade(entidadeColecao);
  const campoLegado = CAMPO_RELACAO_LEGADO[entidadeColecao];

  if (campoLegado) {
    if (!termoRegistro) return `${campoLegado} != ''`;
    const campoNome = CAMPO_NOME_LEGADO[entidadeColecao];
    return `${campoLegado}.${campoNome} ~ "${termoRegistro}"`;
  }

  let idsEntidade = null;
  if (termoRegistro) {
    const registros = await buscarRegistrosParaVinculo(entidadeColecao, termoRegistro, 100);
    if (!registros.length) return FILTRO_SEM_RESULTADO;
    idsEntidade = registros.map((r) => r.id);
  }

  const filtroVinculo = idsEntidade
    ? `entidade_colecao = "${entidadeColecao}" && (${idsEntidade.map((id) => `entidade_id = "${id}"`).join(' || ')})`
    : `entidade_colecao = "${entidadeColecao}"`;

  const vinculos = await listaLimitada('documento_vinculos', 200, {
    filter: `documento_colecao = "documentos_arquivos" && (${filtroVinculo})`,
    $autoCancel: false,
  });
  if (!vinculos.length) return FILTRO_SEM_RESULTADO;

  return vinculos.map((v) => `id = "${v.documento_id}"`).join(' || ');
}

/**
 * Resolve "Tipo de vínculo" + "Registro" para uma leva de anexos já
 * carregada (uso: colunas da listagem — Fase 2). Nunca faz 1 consulta por
 * anexo: batching por tipo de entidade presente na página (no máximo 1
 * consulta a `documento_vinculos` + 1 por tipo de entidade distinto).
 *
 * @param {object[]} anexos - registros de documentos_arquivos (idealmente já com expand paciente_id/profissional_id/contrato_id)
 * @returns {Promise<Record<string, {entidadeColecao: string, tipoVinculoLabel: string, registroLabel: string}>>} mapa anexoId → vínculo resolvido
 */
export async function resolverVinculosDeAnexos(anexos) {
  const resultado = {};
  const idsSemLegado = [];

  for (const a of anexos) {
    if (a.paciente_id) {
      resultado[a.id] = {
        entidadeColecao: 'pacientes',
        tipoVinculoLabel: ENTIDADES_ANEXAVEIS.pacientes.label,
        registroLabel: a.expand?.paciente_id?.nome || a.paciente_id,
      };
    } else if (a.profissional_id) {
      resultado[a.id] = {
        entidadeColecao: 'cuidadoras',
        tipoVinculoLabel: ENTIDADES_ANEXAVEIS.cuidadoras.label,
        registroLabel: a.expand?.profissional_id?.nome || a.profissional_id,
      };
    } else if (a.contrato_id) {
      resultado[a.id] = {
        entidadeColecao: 'contratos',
        tipoVinculoLabel: ENTIDADES_ANEXAVEIS.contratos.label,
        registroLabel: a.expand?.contrato_id?.numero || a.contrato_id,
      };
    } else {
      idsSemLegado.push(a.id);
    }
  }

  if (!idsSemLegado.length) return resultado;

  const filtroIds = idsSemLegado.map((id) => `documento_id = "${id}"`).join(' || ');
  const vinculos = await listaLimitada('documento_vinculos', idsSemLegado.length, {
    filter: `documento_colecao = "documentos_arquivos" && (${filtroIds})`,
    $autoCancel: false,
  });

  const porEntidade = {};
  for (const v of vinculos) {
    (porEntidade[v.entidade_colecao] ||= []).push(v);
  }

  for (const [entidadeColecao, lista] of Object.entries(porEntidade)) {
    const entidade = ENTIDADES_ANEXAVEIS[entidadeColecao];
    if (!entidade) continue; // valor desconhecido/legado — não deveria acontecer pós migration 166, mas não derruba a listagem
    const idsEntidade = lista.map((v) => v.entidade_id);
    const filtroEnt = idsEntidade.map((id) => `id = "${id}"`).join(' || ');
    const registros = await listaLimitada(entidade.colecao, idsEntidade.length, {
      filter: filtroEnt,
      ...(entidade.expand ? { expand: entidade.expand } : {}),
      $autoCancel: false,
    });
    const porId = Object.fromEntries(registros.map((r) => [r.id, entidade.montarLabel(r)]));
    for (const v of lista) {
      resultado[v.documento_id] = {
        entidadeColecao,
        tipoVinculoLabel: entidade.label,
        registroLabel: porId[v.entidade_id] || v.entidade_id,
      };
    }
  }

  return resultado;
}
