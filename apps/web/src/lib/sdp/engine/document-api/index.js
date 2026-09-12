/**
 * SDP · Document API — fachada única do Document Engine (04_DOCUMENT_API.md)
 * Cláusulas: SC-ARQ-02/03/07 · CT-04.
 *
 * B8: fachada pública COMPLETA — gerarDocumento (ciclo completo com ganchos
 * SC-ARQ-07 + materialização G-AR08), renderizar (preview/projeção — AR-25,
 * sem ganchos), imprimir (delega Print Engine/B7), exportar (declarado no
 * B8, implementado no B9 — delega ao Export Engine), validar, explicar,
 * ciclo de vida de template (G-AR04, delega ao Template Registry/B8) e
 * catálogo de placeholders. Superfície exposta publicamente em
 * `sdp/index.js` (SC-ARQ-02 · CT-04).
 *
 * B9: `exportar` passa a delegar ao Export Engine (`platform/export-engine`,
 * 11_EXPORT_ENGINE.md) — mesmo padrão de delegação de `imprimir`/Print
 * Engine (B7/B8). Aceita a MESMA entrada canônica do Export Engine:
 * documento materializado de `gerarDocumento` (reaproveita o snapshot de
 * marca — G-AR08), árvore semântica + `opcoes.marca`, ou um
 * DocumentoRenderizavel já projetado.
 *
 * MÓDULO DE CONTEXTO (04 §5): `montarContexto` monta o contexto por
 * namespaces consumido pelo Placeholder Engine — o namespace `empresa` vem
 * EXCLUSIVAMENTE do CompanyTheme (SC-FUND-02), nunca de outra fonte.
 *
 * GANCHOS TRANSVERSAIS (SC-ARQ-07): `podeGerarDocumento` (pré),
 * `businessRulesEngine`/`domainEvents.documentoGerado` (pós) são recebidos
 * como CALLBACKS INJETÁVEIS em `opcoes.ganchos` — decisão registrada no B8:
 * a SDP não importa `operationalStateEngine`/`businessRulesEngine`/
 * `domainEvents` legados (isso violaria SC-ARQ-04/CT-04 — núcleo agnóstico a
 * módulos de negócio). Sem gancho informado, o comportamento é permissivo
 * (pré: permite; pós: no-op) — o consumidor de negócio é quem liga os
 * ganchos reais na integração (fora do escopo do B8, que entrega o MECANISMO).
 *
 * MATERIALIZAÇÃO (G-AR08, `04` §3.0.1): `gerarDocumento` retorna a tríade
 * (árvore resolvida + versões + artefatoEmissao) mas NÃO escreve na
 * collection de negócio `documentos_gerados` (fora da SDP — SC-ARQ-08; essa
 * integração real nasce no B10/Ata). `opcoes.registrarDocumentoGerado`, se
 * fornecido, recebe a tríade materializada — porta injetável, sem escrita
 * real neste bloco (restrição explícita do B8: nenhum documento real).
 *
 * FRONTEIRA: consumo externo somente via sdp/index.js (SC-ARQ-02 · CT-04).
 */
import { DDS_VERSION } from '../../version.js';
import { ERR, SdpError, falhar } from './error-codes.js';
import { TIPOS_DE_NO, TIPOS_DADO, TIPOS_CALLOUT, TONS_BADGE, validarNo } from './node-types.js';
import { serializarArvore, desserializarArvore, congelarProfundo } from './tree.js';
import { validarArvore } from '../validation/index.js';
import { resolverArvore } from '../placeholder/index.js';
import { criarCatalogo, mesclarCatalogos, catalogoEmpresa } from '../placeholder/catalogo.js';
import { namespaceEmpresa, resolverCompanyTheme } from '../../dds/brand-layer/index.js';
import { companyThemeNeutro, companyThemeNeutroComMarca } from '../../dds/brand-layer/fixtures-neutras.js';
import { projetarDocumento } from '../render/index.js';
import { renderizarHtml } from '../render/renderers/html.js';
import { comporImpressao } from '../../platform/print-engine/index.js';
import { templateRegistry } from '../../platform/template-registry/index.js';
import { exportEngine } from '../../platform/export-engine/index.js';
import { validarPacoteDocx } from '../../platform/export-engine/validarPacoteDocx.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Document API',
  camada: 'engine',
  especificacao: '04_DOCUMENT_API.md',
  implementadoEm: 'B1 (builder) / B8 (fachada completa)',
  implementado: true,
});

export { criarBuilder } from './builder.js';
export { ERR, SdpError, falhar } from './error-codes.js';
export {
  TIPOS_DE_NO, TIPOS_DADO, TIPOS_CALLOUT, TONS_BADGE, validarNo,
  // EPIC-021 — Document Studio, Estágio 2 (2026-07-23): os domínios fechados
  // da DDS v1.1 (Biblioteca Documental Premium — MetadataBar/ApprovalBlock/
  // Watermark/ConfidentialityBanner) e os dois domínios de alinhamento já
  // existiam em `node-types.js` desde a Fase 3, mas nunca tinham sido
  // adicionados a este re-export — gap pré-existente na fachada pública, não
  // uma mudança de comportamento (os valores já eram usados internamente por
  // `validarNo`; só não eram alcançáveis por consumidores externos como o
  // editor estrutural do Document Studio, que precisa deles para montar
  // seletores de domínio fechado nos formulários de propriedades).
  // Puramente aditivo — nenhum nome removido/alterado (CT-04/SC-ARQ-02:
  // continua sendo a ÚNICA porta pública do Engine).
  STATUS_APROVACAO, ESTADOS_WATERMARK, NIVEIS_CONFIDENCIALIDADE, QUEBRAS,
  ALINHAMENTOS_PARAGRAFO, ALINHAMENTOS_COLUNA,
} from './node-types.js';
export { serializarArvore, desserializarArvore, congelarProfundo } from './tree.js';

// Geometria de assinatura (2026-09-11, Fase 2 da reestruturação).
// `lib/documentExportService.js:48` importava
// `./sdp/engine/render/dimensaoAssinatura.js` DIRETO — bypass da fachada,
// proibido por SC-ARQ-02. O CT-04 não pegava: seu regex exigia o trecho
// literal `lib/sdp/engine/`, e um import relativo de dentro do próprio
// `lib/` não o contém.
//
// A saída passa por AQUI, e não por um `export` novo em `sdp/index.js`,
// porque o próprio CT-04 proíbe a fachada de reexportar
// `engine/{render,placeholder,validation,formatting}` por caminho direto —
// ela só pode reexportar a Document API. Este módulo já é o agregador
// legítimo do Render Engine (ver os imports de `../render/*` acima), então
// é o endereço certo para expor duas constantes geométricas puras.
export { dimensaoAssinaturaMm, MM_PARA_PX_96DPI } from '../render/dimensaoAssinatura.js';

/* ═══════════════════════ módulo de contexto (04 §5) ══════════════════════ */

/**
 * Monta o contexto por namespaces consumido pelo Placeholder Engine.
 * Herdeiro do `documentContextBuilder` legado — SEM o acoplamento de empresa
 * (DDS-0 §4.3): o namespace `empresa` vem exclusivamente do CompanyTheme.
 */
export function montarContexto(namespacesNegocio = {}, companyTheme) {
  if (!companyTheme) {
    falhar(ERR.BRAND_AUSENTE, 'módulo de contexto exige CompanyTheme resolvido — não existe documento sem marca (SC-ARQ-05)');
  }
  return Object.freeze({ ...namespacesNegocio, empresa: namespaceEmpresa(companyTheme) });
}

/** Catálogo completo (entradas de negócio fornecidas pelo chamador + namespace `empresa`, SC-FUND-02). */
export function catalogoPlaceholders(entradasNegocio = []) {
  return mesclarCatalogos(criarCatalogo(entradasNegocio), catalogoEmpresa());
}

/* ═══════════════ Brand Layer via fachada (B10 — divergência aditiva) ═══════
 * SC-BRD-02 declara a Brand Layer "a única ponte" entre organization_settings
 * e documentos; SC-ARQ-02 declara a Document API "a única porta de entrada"
 * do Engine. Até o B9, nenhuma das duas cláusulas era alcançável ao mesmo
 * tempo por um consumidor externo real: `gerarDocumento`/`renderizar` já
 * exigiam `opcoes.marca` PRONTO, mas nada na fachada resolvia
 * organization_settings → CompanyTheme — um consumidor externo só
 * conseguiria montar a marca reimplementando a Brand Layer fora da SDP
 * (violação de SC-BRD-02) ou importando `dds/brand-layer` diretamente
 * (violação de SC-ARQ-02/CT-04). O B10 é o primeiro consumidor REAL da SDP
 * (Ata via organization_settings de produção) e expõe a lacuna na prática.
 *
 * Resolução (aditiva — SC-VER-02 MINOR, nenhuma cláusula SC-* alterada):
 * reexportar as DUAS operações que a Brand Layer já implementa desde o B3
 * (`resolverCompanyTheme`, `companyThemeNeutro`) como funções nomeadas da
 * Document API — mesmo padrão já usado para `namespaceEmpresa` (importado
 * aqui desde o B8). Nenhuma lógica nova, nenhuma mudança de comportamento da
 * Brand Layer (`dds/brand-layer/index.js` — intocado). */

/** `resolverMarca(registroOrganizationSettings)` — Brand Layer via fachada (07 §2, SC-BRD-02). Fail-closed: ver ERR_BRAND_AUSENTE/INCOMPLETO. */
export function resolverMarca(registroOrganizationSettings) {
  return resolverCompanyTheme(registroOrganizationSettings);
}

/** `marcaNeutraDeTeste()` — CompanyTheme neutro da Brand Layer de teste (SC-BRD-03/SC-GLD-04), para fixtures/preview/homologação de consumidores externos. */
export function marcaNeutraDeTeste() {
  return companyThemeNeutro();
}

/**
 * `marcaNeutraComCoresDeTeste()` — variante do CompanyTheme neutro de teste
 * que TAMBÉM inclui cores/tipografia de marca (`companyThemeNeutroComMarca`,
 * ampliação B6 documentada em `dds/brand-layer/fixtures-neutras.js`).
 *
 * Necessária para qualquer geração completa que passe pelo Render Engine
 * (`SDP.preview`/`SDP.print`/`SDP.export`): os slots `color.brand.*` NÃO têm
 * fallback estrutural (SC-ARQ-05 — brand color nunca tem fallback), logo
 * `marcaNeutraDeTeste()` (sem cores) é suficiente para `SDP.generate`
 * (resolve só placeholders, não aparência), mas insuficiente para qualquer
 * render/print/export — mesma razão pela qual a suíte interna da SDP (B6/B7/
 * B8) já usa `companyThemeNeutroComMarca()` (nunca `companyThemeNeutro()`)
 * sempre que projeta/renderiza. Aditiva (SC-VER-02 MINOR) — mesmo padrão de
 * `marcaNeutraDeTeste`, nenhuma lógica nova na Brand Layer.
 */
export function marcaNeutraComCoresDeTeste() {
  return companyThemeNeutroComMarca();
}

/* ═══════════════════════ validação pública (04 §7) ═══════════════════════ */

/** `SDP.validate(arvore)` — nunca lança; retorna { valida, erros }. */
export function validar(arvore) {
  return validarArvore(arvore);
}

/* ═══════════════════════ ciclo de vida de template (G-AR04, 04 §3.1) ═════ */

export function registrarTemplate(definicao, opcoes = {}) {
  return (opcoes.registry ?? templateRegistry).registrar(definicao, opcoes);
}
export function atualizarTemplate(id, definicaoParcial, opcoes = {}) {
  return (opcoes.registry ?? templateRegistry).atualizar(id, definicaoParcial, opcoes);
}
export function publicarTemplate(id, opcoes = {}) {
  return (opcoes.registry ?? templateRegistry).publicar(id, opcoes);
}
export function arquivarTemplate(id, opcoes = {}) {
  return (opcoes.registry ?? templateRegistry).arquivar(id, opcoes);
}
export function listarTemplates(filtro = {}) {
  return (filtro.registry ?? templateRegistry).listar(filtro);
}
export function obterTemplate(id, opcoes = {}) {
  return (opcoes.registry ?? templateRegistry).obter(id, opcoes);
}
export function historicoTemplate(id, opcoes = {}) {
  return (opcoes.registry ?? templateRegistry).historico(id);
}
export function templatesQueReferenciam(chave, opcoes = {}) {
  return (opcoes.registry ?? templateRegistry).templatesQueReferenciam(chave);
}

/**
 * `criarTemplateRegistry(opcoes)` — B13: reexportação do FACTORY que o
 * Registry já expunha desde o B8 (`platform/template-registry/index.js`),
 * fechando a mesma lacuna já resolvida no B10 para a Brand Layer
 * (`resolverMarca`/`marcaNeutraDeTeste`): sem isto, nenhum consumidor
 * externo real conseguia criar uma instância PRÓPRIA do Registry (ex.: sobre
 * um store com persistência real) sem violar SC-ARQ-02/CT-04 (importar
 * `platform/template-registry` diretamente). Reexportação pura — nenhuma
 * lógica nova, nenhuma mudança de comportamento do Registry. A instância
 * assim criada é usada via `opcoes.registry` em `registrarTemplate`/
 * `gerarDocumento`/etc. (já suportado desde o B8), nunca por caminho próprio.
 */
export { criarTemplateRegistry } from '../../platform/template-registry/index.js';

/* ═══════════════ Smart Layout Engine via fachada (DDS-2 Sprint 2) ═════════
 * Mesmo padrão de reexportação pura já usado acima para Brand Layer/Template
 * Registry: `platform/smart-layout` é o único autor da lógica; aqui só se
 * reabre a porta pública (SC-ARQ-02 · CT-04) para que consumidores externos
 * (ex.: futuros módulos de `lib/documentos-sdp/*` ou o Document Studio)
 * montem árvores por categoria sem importar `platform/smart-layout`
 * diretamente. Nenhuma lógica nova aqui. */
export { CATEGORIAS_SMART_LAYOUT, PERFIS_LAYOUT, resolverPerfil, montarDocumento } from '../../platform/smart-layout/index.js';

/* ═══════════════════════ geração e ciclo de vida (04 §3) ═════════════════ */

/**
 * `gerarDocumento(templateRef, contexto, opcoes)` — 04 §3: Registry (template
 * PUBLICADO) → gancho pré → Placeholder Engine → validação → materialização
 * (G-AR08) → gancho pós → registro de negócio (porta injetável). Fail-closed
 * em qualquer etapa — nunca documento parcial.
 */
export function gerarDocumento(templateRef, contexto = {}, opcoes = {}) {
  // `modoEmBranco` (2026-07-24): repassado ao Placeholder Engine — emissão
  // oficial "para preenchimento manual" (campos obrigatórios vazios saem em
  // branco em vez de abortar; ver `validar()` em engine/placeholder). Todo o
  // resto do fluxo (Registry, permissões, ganchos, marca, materialização,
  // registro) permanece EXATAMENTE o mesmo — não é um pipeline paralelo.
  const { registry = templateRegistry, ganchos = {}, catalogo = null, marca, papel, modoEmBranco = false } = opcoes;

  const template = typeof templateRef === 'string' ? registry.obter(templateRef, { papel }) : templateRef;
  if (!template || typeof template !== 'object') {
    falhar(ERR.TEMPLATE_NAO_ENCONTRADO, 'gerarDocumento exige um templateRef (id) ou um template já obtido do Registry');
  }
  if (template.estado !== 'publicado') {
    falhar(ERR.TEMPLATE_ESTADO_INVALIDO, `template "${template.id}" não está publicado — apenas templates publicados geram documentos (09 §3.4)`, { id: template.id, estado: template.estado });
  }
  if (papel !== undefined) {
    // fail-closed explícito de geração por permissão (09 §2 — ação "gerar")
    const permitidos = template.permissoes?.gerar ?? [];
    if (!permitidos.includes(papel)) {
      falhar(ERR.PERMISSAO_NEGADA, `papel "${papel}" sem permissão "gerar" para o template "${template.id}"`, { papel, templateId: template.id });
    }
  }

  // Gancho PRÉ (SC-ARQ-07): slot `podeGerarDocumento` — injetável, permissivo por padrão.
  // C26 (PD-03): o slot fica, a SC-ARQ-07 continua valendo sobre ele. O que
  // sumiu foi a função homônima do `operationalStateEngine`, que vivia fora da
  // SDP e nunca foi injetada aqui — nenhum consumidor de produção passa
  // `ganchos`, então este caminho sempre caiu no default permissivo.
  const podeGerar = ganchos.podeGerarDocumento ?? (() => true);
  if (!podeGerar({ template, contexto })) {
    falhar(ERR.ESTADO_GERACAO_NEGADA, 'geração negada pelo gancho operacional (podeGerarDocumento)', { templateId: template.id });
  }

  if (!marca) {
    falhar(ERR.BRAND_AUSENTE, 'gerarDocumento exige CompanyTheme resolvido — não existe documento sem marca (SC-ARQ-05)');
  }

  const contextoCompleto = montarContexto(contexto, marca);
  const { arvore: arvoreResolvida, relatorio } = resolverArvore(template.arvore, contextoCompleto, { catalogo, modoEmBranco });

  // Materialização (G-AR08, 04 §3.0.1) — tríade: árvore resolvida + versões + artefato de emissão (B9).
  const materializado = Object.freeze({
    arvore: arvoreResolvida,
    versoes: Object.freeze({
      versaoDDS: DDS_VERSION,
      template: Object.freeze({ id: template.id, versao: template.versaoAtual }),
      marca: Object.freeze({ snapshot: marca }),
    }),
    artefatoEmissao: null,
  });

  // Ganchos PÓS (SC-ARQ-07) — injetáveis, no-op por padrão.
  ganchos.businessRulesEngine?.({ template, materializado });
  ganchos.domainEvents?.documentoGerado?.({ template, materializado });

  // Registro em documentos_gerados é collection de NEGÓCIO fora da SDP (SC-ARQ-08) —
  // porta injetável; o B8 nunca escreve em collection de negócio diretamente
  // (restrição do bloco: nenhum documento real — integração real no B10/Ata).
  const registroId = opcoes.registrarDocumentoGerado?.(materializado) ?? null;

  return Object.freeze({ ...materializado, relatorio, registroId });
}

/**
 * `renderizar(arvore, opcoes)` — projeção/preview (AR-25): NUNCA passa pelos
 * ganchos de `gerarDocumento`, nunca registra documento, sem efeito de
 * negócio. Se `opcoes.contexto` for informado, resolve placeholders antes de
 * projetar (preview com dados); caso contrário assume a árvore já resolvida.
 */
export function renderizar(arvore, opcoes = {}) {
  // `modoEmBranco` (2026-07-24): mesmo passthrough já feito em `gerarDocumento`
  // — usado pela RECONSTRUÇÃO de documentos persistidos (snapshot de contexto
  // reaplicado sobre a árvore do template para exportação Word/PDF nativa):
  // um snapshot pode conter campos vazios legítimos (emissão em branco), e o
  // relaxamento se limita à ausência (tipo/catálogo continuam fail-closed).
  const { contexto, marca, destino = 'html', catalogo = null, auditoria = false, modoEmBranco = false } = opcoes;
  if (!marca) {
    falhar(ERR.BRAND_AUSENTE, 'renderizar exige CompanyTheme resolvido — não existe documento sem marca (SC-ARQ-05)');
  }

  let arvoreParaProjetar = arvore;
  if (contexto) {
    const contextoCompleto = montarContexto(contexto, marca);
    ({ arvore: arvoreParaProjetar } = resolverArvore(arvore, contextoCompleto, { catalogo, modoEmBranco }));
  }

  const documentoRenderizavel = projetarDocumento(arvoreParaProjetar, {
    marca, template: arvore?.meta?.template ?? null, categoria: arvore?.meta?.categoria ?? null,
  });

  if (destino === 'renderizavel') return documentoRenderizavel;
  if (destino === 'html') return renderizarHtml(documentoRenderizavel, { auditoria });
  falhar(ERR.MODULO_NAO_IMPLEMENTADO, `renderizar(): destino "${destino}" não suportado nesta versão (portas disponíveis: html, renderizavel)`, { destino });
}

/** `imprimir(arvoreOuDocumentoRenderizavel, opcoes)` — delega ao Print Engine (12_PRINT_ENGINE.md, B7). */
export function imprimir(arvoreOuDocumentoRenderizavel, opcoes = {}) {
  const documentoRenderizavel = arvoreOuDocumentoRenderizavel?.mapaTokensResolvidos
    ? arvoreOuDocumentoRenderizavel
    : renderizar(arvoreOuDocumentoRenderizavel, { ...opcoes, destino: 'renderizavel' });
  return comporImpressao(documentoRenderizavel);
}

/**
 * `exportar(documentoRefOuArvoreOuRenderizavel, formato, opcoes)` — delega
 * ao Export Engine (`11_EXPORT_ENGINE.md`, B9). O Export nunca renderiza
 * por conta própria (11 §5) — a projeção/composição, quando necessárias,
 * são obtidas pelo próprio Export Engine (Render Engine/B6, Print
 * Engine/B7), nunca por esta fachada. `opcoes.exportEngine` permite
 * injetar uma instância customizada (mesmo padrão de `opcoes.registry` em
 * `gerarDocumento`) — por padrão usa a instância única do módulo.
 */
export function exportar(documentoRefOuArvoreOuRenderizavel, formato, opcoes = {}) {
  return (opcoes.exportEngine ?? exportEngine).exportar(documentoRefOuArvoreOuRenderizavel, formato, opcoes);
}

/**
 * `validarPacoteExportado(bytes)` — valida a integridade estrutural de um
 * pacote .docx já produzido por `exportar(..., 'docx')`: partes
 * obrigatórias do contêiner, Content Types, Relationships de mídia e
 * binários de imagem genuínos em `word/media` (2026-07-24 — requisito
 * explícito do usuário, ver `platform/export-engine/validarPacoteDocx.js`).
 * Único caminho para consumidores externos chegarem a essa checagem
 * (SC-ARQ-02 — fachada única, CT-04): nunca importam
 * `platform/export-engine/*` diretamente.
 */
export function validarPacoteExportado(bytes) {
  return validarPacoteDocx(bytes);
}

/** `explicar(documentoRef | resultadoGeracao | resultadoValidacao)` — explicabilidade (04 §3). */
export function explicar(alvo) {
  if (alvo && typeof alvo === 'object' && 'relatorio' in alvo && 'versoes' in alvo) {
    return Object.freeze({ tipo: 'geracao', versoes: alvo.versoes, relatorioPlaceholders: alvo.relatorio });
  }
  if (alvo && typeof alvo === 'object' && Array.isArray(alvo.erros)) {
    return Object.freeze({ tipo: 'validacao', valida: alvo.valida ?? alvo.erros.length === 0, erros: alvo.erros });
  }
  if (alvo && typeof alvo === 'object' && Array.isArray(alvo.historico)) {
    return Object.freeze({ tipo: 'template', id: alvo.id, estado: alvo.estado, versaoAtual: alvo.versaoAtual, historico: alvo.historico });
  }
  return Object.freeze({ tipo: 'desconhecido', alvo });
}
