/**
 * documentos-sdp/registry-persistencia · pocketbase-adapter.js
 *
 * B13 — tradução entre o `registro` do Registry síncrono da SDP (formato
 * documentado em `09_TEMPLATE_REGISTRY.md` §2) e as linhas das collections
 * `sdp_templates`/`sdp_template_versoes` (migrations 126/127). Nenhuma regra
 * de negócio aqui — apenas leitura/escrita tipada, mesmo espírito de
 * `services/templatesService.js` (DAL), mas para as collections da SDP.
 *
 * Import permitido: este arquivo vive fora de `lib/sdp/` e não importa nada
 * de `lib/sdp/*` — apenas o cliente PocketBase (`@/lib/pocketbaseClient`).
 */

const COL_TEMPLATES = 'sdp_templates';
const COL_VERSOES = 'sdp_template_versoes';

/** Reconstrói o `registro` (formato do núcleo síncrono) a partir de uma linha `sdp_templates` + suas linhas `sdp_template_versoes` (ordenadas por versão). */
export function registroDeLinhas(linhaTemplate, linhasHistorico) {
  return {
    id: linhaTemplate.registry_id,
    codigo: linhaTemplate.codigo,
    nome: linhaTemplate.nome,
    categoria: linhaTemplate.categoria,
    estado: linhaTemplate.estado,
    versaoAtual: linhaTemplate.versao_atual,
    versaoDDS: linhaTemplate.versao_dds,
    arvore: linhaTemplate.arvore,
    componentes: linhaTemplate.componentes ?? [],
    placeholders: linhaTemplate.placeholders ?? [],
    permissoes: linhaTemplate.permissoes ?? {},
    autor: linhaTemplate.autor || null,
    criadoEm: linhaTemplate.criado_em,
    atualizadoEm: linhaTemplate.atualizado_em,
    historico: [...linhasHistorico]
      .sort((a, b) => a.versao - b.versao)
      .map((v) => ({ versao: v.versao, arvore: v.arvore, motivo: v.motivo || null, autor: v.autor || null, data: v.data })),
    // Metadado interno do wiring (não pertence ao formato do núcleo SDP) —
    // guardado com prefixo `_` para não colidir com o registro real e para
    // ser explicitamente descartado por quem consome `registroDeLinhas`.
    _pbRowId: linhaTemplate.id,
  };
}

/** Carrega TODOS os templates persistidos (todas as páginas) com seus históricos, para hidratação no boot. */
export async function carregarTudoParaHidratacao(pb) {
  const [linhasTemplates, linhasVersoes] = await Promise.all([
    pb.collection(COL_TEMPLATES).getFullList({ sort: 'created', $autoCancel: false }),
    pb.collection(COL_VERSOES).getFullList({ sort: 'versao', $autoCancel: false }),
  ]);
  const versoesPorTemplate = new Map();
  for (const v of linhasVersoes) {
    const lista = versoesPorTemplate.get(v.template) ?? [];
    lista.push(v);
    versoesPorTemplate.set(v.template, lista);
  }
  return linhasTemplates.map((linha) => registroDeLinhas(linha, versoesPorTemplate.get(linha.id) ?? []));
}

/** Cria a linha `sdp_templates` + a(s) linha(s) `sdp_template_versoes` de um registro NOVO (registrar() sempre entrega exatamente 1 entrada de histórico). Retorna o id da linha PocketBase criada. */
export async function criarTemplatePersistido(pb, registro) {
  const linha = await pb.collection(COL_TEMPLATES).create({
    registry_id: registro.id,
    codigo: registro.codigo,
    nome: registro.nome,
    categoria: registro.categoria,
    estado: registro.estado,
    versao_atual: registro.versaoAtual,
    versao_dds: registro.versaoDDS,
    arvore: registro.arvore,
    componentes: registro.componentes,
    placeholders: registro.placeholders,
    permissoes: registro.permissoes,
    autor: registro.autor,
    criado_em: registro.criadoEm,
    atualizado_em: registro.atualizadoEm,
  }, { $autoCancel: false });

  try {
    for (const entrada of registro.historico) {
      await pb.collection(COL_VERSOES).create({
        template: linha.id,
        versao: entrada.versao,
        arvore: entrada.arvore,
        motivo: entrada.motivo,
        autor: entrada.autor,
        data: entrada.data,
      }, { $autoCancel: false });
    }
  } catch (e) {
    // Falha PARCIAL (linha `sdp_templates` criada, histórico incompleto) —
    // limpa o que já foi escrito antes de propagar, para nunca deixar um
    // template órfão/inconsistente em PocketBase (fail-closed, mesmo
    // espírito de CT-08/SC-DS-05).
    await reverterCriacao(pb, linha.id);
    throw e;
  }
  return linha.id;
}

/**
 * Atualiza a linha `sdp_templates` viva (nome/categoria/árvore/manifestos/
 * estado/versão) e, se `novaEntradaHistorico` for informada (atualizar()
 * sempre acrescenta exatamente uma; publicar()/arquivar() não tocam
 * histórico), grava a nova linha em `sdp_template_versoes`.
 */
export async function atualizarTemplatePersistido(pb, pbRowId, registro, novaEntradaHistorico) {
  // ADR-013 — ordem invertida deliberadamente (Gate 4, Sprint 0): a linha em
  // `sdp_template_versoes` é o passo que pode falhar (índice único
  // template+versao); gravá-la ANTES de `sdp_templates.update()` garante que
  // uma falha aqui nunca deixa `sdp_templates.versao_atual` adiantado sem a
  // linha de histórico correspondente (o cenário de escrita parcial
  // encontrado e reparado via migration 137). Mesmo espírito do invariante
  // já documentado em `store-memoria.js` (`snapshot` = "PONTO DE FALHA
  // ISOLADO, ANTES do registro vivo ser tocado").
  let versaoCriada = null;
  if (novaEntradaHistorico) {
    versaoCriada = await pb.collection(COL_VERSOES).create({
      template: pbRowId,
      versao: novaEntradaHistorico.versao,
      arvore: novaEntradaHistorico.arvore,
      motivo: novaEntradaHistorico.motivo,
      autor: novaEntradaHistorico.autor,
      data: novaEntradaHistorico.data,
    }, { $autoCancel: false });
  }

  try {
    await pb.collection(COL_TEMPLATES).update(pbRowId, {
      nome: registro.nome,
      categoria: registro.categoria,
      estado: registro.estado,
      versao_atual: registro.versaoAtual,
      versao_dds: registro.versaoDDS,
      arvore: registro.arvore,
      componentes: registro.componentes,
      placeholders: registro.placeholders,
      permissoes: registro.permissoes,
      atualizado_em: registro.atualizadoEm,
    }, { $autoCancel: false });
  } catch (e) {
    // Rollback compensatório (PocketBase, via SDK cliente, não expõe
    // transação entre collections): se o update falhar DEPOIS da linha de
    // histórico já ter sido criada, remove essa linha imediatamente — nunca
    // deixa `sdp_template_versoes` adiantado sem o `sdp_templates.versao_atual`
    // correspondente (o inverso exato do cenário reparado na migration 137).
    if (versaoCriada) {
      await pb.collection(COL_VERSOES).delete(versaoCriada.id, { $autoCancel: false });
    }
    throw e;
  }
}

/** Reverte uma criação que falhou na verificação de integridade (rollback, mesmo espírito de CT-08). `sdp_template_versoes` tem `cascadeDelete: false`, então as linhas de histórico órfãs (caso existam) são removidas explicitamente antes. */
export async function reverterCriacao(pb, pbRowId) {
  try {
    const orfas = await pb.collection(COL_VERSOES).getFullList({ filter: `template = "${pbRowId}"`, $autoCancel: false });
    for (const v of orfas) await pb.collection(COL_VERSOES).delete(v.id, { $autoCancel: false });
  } finally {
    await pb.collection(COL_TEMPLATES).delete(pbRowId, { $autoCancel: false });
  }
}
