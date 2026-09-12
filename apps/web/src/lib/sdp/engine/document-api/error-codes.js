/**
 * SDP · Catálogo de exceções do Document Engine (04_DOCUMENT_API.md §6)
 * Herda e reorganiza o papel do errorCodes.js legado (matriz §1.1).
 * Toda exceção carrega código estável + contexto explicável (insumo do
 * `explicar()` — B8). Famílias congeladas: ERR_TEMPLATE_* · ERR_ARVORE_* ·
 * ERR_PLACEHOLDER_* · ERR_BRAND_* · ERR_PERMISSAO_* · ERR_INTEGRIDADE_* ·
 * ERR_ESTADO_* (códigos específicos dentro das famílias são de implementação).
 */

export class SdpError extends Error {
  constructor(codigo, mensagem, contexto = {}) {
    super(`${codigo}: ${mensagem}`);
    this.name = 'SdpError';
    this.codigo = codigo;
    this.contexto = contexto;
  }
}

/** Códigos usados no B1 (builder + validação estrutural). */
export const ERR = Object.freeze({
  // Estrutura da árvore (família ERR_ARVORE_*)
  ARVORE_INVALIDA: 'ERR_ARVORE_INVALIDA',
  ARVORE_NO_DESCONHECIDO: 'ERR_ARVORE_NO_DESCONHECIDO',
  ARVORE_FILHO_INVALIDO: 'ERR_ARVORE_FILHO_INVALIDO',
  ARVORE_COVER_DUPLICADA: 'ERR_ARVORE_COVER_DUPLICADA',
  ARVORE_COVER_POSICAO: 'ERR_ARVORE_COVER_POSICAO',
  ARVORE_CONTEUDO_PROIBIDO: 'ERR_ARVORE_CONTEUDO_PROIBIDO',
  HEADER_DUPLICADO: 'ERR_HEADER_DUPLICADO',
  FOOTER_DUPLICADO: 'ERR_FOOTER_DUPLICADO',
  ANINHAMENTO: 'ERR_ANINHAMENTO',
  // Propriedades e operações do builder (04 §2)
  PROP_INVALIDA: 'ERR_PROP_INVALIDA',
  TITULO_VAZIO: 'ERR_TITULO_VAZIO',
  NIVEL_INVALIDO: 'ERR_NIVEL_INVALIDO',
  COLUNAS_VAZIAS: 'ERR_COLUNAS_VAZIAS',
  LINHA_INCOMPATIVEL: 'ERR_LINHA_INCOMPATIVEL',
  ROTULO_VAZIO: 'ERR_ROTULO_VAZIO',
  TIPO_DADO_DESCONHECIDO: 'ERR_TIPO_DADO_DESCONHECIDO',
  TIPO_CALLOUT_DESCONHECIDO: 'ERR_TIPO_CALLOUT_DESCONHECIDO',
  CONTEUDO_VAZIO: 'ERR_CONTEUDO_VAZIO',
  SIGNATARIOS_VAZIO: 'ERR_SIGNATARIOS_VAZIO',
  SIGNATARIO_SEM_NOME_E_PAPEL: 'ERR_SIGNATARIO_SEM_NOME_E_PAPEL',
  ENTRADA_REVISAO_INCOMPLETA: 'ERR_ENTRADA_REVISAO_INCOMPLETA',
  // DDS v1.1 (MINOR — Biblioteca Documental Premium, Golden Layout 2026-07-17)
  APROVADORES_VAZIO: 'ERR_APROVADORES_VAZIO',
  APROVADOR_INCOMPLETO: 'ERR_APROVADOR_INCOMPLETO',
  METADATABAR_CODIGO_AUSENTE: 'ERR_METADATABAR_CODIGO_AUSENTE',
  NO_UNICO_DUPLICADO: 'ERR_NO_UNICO_DUPLICADO',
  // Smart Layout Engine (família ERR_SMART_LAYOUT_* — DDS-2 Sprint 2, platform/smart-layout)
  SMART_LAYOUT_CATEGORIA_DESCONHECIDA: 'ERR_SMART_LAYOUT_CATEGORIA_DESCONHECIDA',
  SMART_LAYOUT_COMPONENTE_NAO_PERMITIDO: 'ERR_SMART_LAYOUT_COMPONENTE_NAO_PERMITIDO',
  // Placeholders (família ERR_PLACEHOLDER_* — sintaxe no B1; catálogo/resolução/tipo no B5)
  PLACEHOLDER_SINTAXE: 'ERR_PLACEHOLDER_SINTAXE',
  PLACEHOLDER_NAO_ARRAY: 'ERR_PLACEHOLDER_NAO_ARRAY',
  PLACEHOLDER_DESCONHECIDO: 'ERR_PLACEHOLDER_DESCONHECIDO',
  PLACEHOLDER_NAO_RESOLVIDO: 'ERR_PLACEHOLDER_NAO_RESOLVIDO',
  PLACEHOLDER_TIPO: 'ERR_PLACEHOLDER_TIPO',
  // Formatting (família ERR_FORMATO_* — B5; 10_PLACEHOLDER_ENGINE.md §5)
  FORMATO_DESCONHECIDO: 'ERR_FORMATO_DESCONHECIDO',
  // Brand Layer (família ERR_BRAND_* — B3; SC-ARQ-05..06, ADR-002)
  BRAND_AUSENTE: 'ERR_BRAND_AUSENTE',
  BRAND_INCOMPLETO: 'ERR_BRAND_INCOMPLETO',
  // Render Engine (família ERR_BRAND_*/ERR_RENDER_* — B6; 08 §3, SC-ARQ-04..06)
  // Slot de identidade sem valor no CompanyTheme E sem fallback estrutural
  // declarado na própria referência (06 §2.2: fallback de marca é PROIBIDO
  // por SC-ARQ-05 — só typography.brand.* tem fallback estrutural legítimo).
  // Decisão registrada no B6 (gate herdado do B4, risco residual #1):
  // fail-closed, nunca cor/tipografia inventada nem render parcial.
  BRAND_SLOT_AUSENTE: 'ERR_BRAND_SLOT_AUSENTE',
  RENDER_ARVORE_INVALIDA: 'ERR_RENDER_ARVORE_INVALIDA',
  RENDER_TOKEN_DESCONHECIDO: 'ERR_RENDER_TOKEN_DESCONHECIDO',
  // Print Engine (familia ERR_PRINT_* - B7; 12_PRINT_ENGINE.md par. 7 item 5,
  // SC-PRT-01..06). Fail-closed: composicao impossivel dentro dos contratos
  // (ex.: cabecalho/rodape ausentes sem a excecao unica da Cover, ou bloco
  // indivisivel - SignatureBlock/Cover/Callout/FieldGroup - contendo em seu
  // interior uma quebra forcada que contradiz seu proprio contrato de
  // nao-quebra) nunca produz sobreposicao ou corte silencioso.
  PRINT_COMPOSICAO: 'ERR_PRINT_COMPOSICAO',
  // Template Registry (família ERR_TEMPLATE_*/ERR_PERMISSAO_*/ERR_INTEGRIDADE_* — B8;
  // 09_TEMPLATE_REGISTRY.md, CT-08/CT-09, gate G-AR04).
  TEMPLATE_NAO_ENCONTRADO: 'ERR_TEMPLATE_NAO_ENCONTRADO',
  TEMPLATE_VERSAO_DDS: 'ERR_TEMPLATE_VERSAO_DDS',
  TEMPLATE_ESTADO_INVALIDO: 'ERR_TEMPLATE_ESTADO_INVALIDO',
  TEMPLATE_MANIFESTO_INVALIDO: 'ERR_TEMPLATE_MANIFESTO_INVALIDO',
  PERMISSAO_NEGADA: 'ERR_PERMISSAO_NEGADA',
  INTEGRIDADE_POS_ESCRITA: 'ERR_INTEGRIDADE_POS_ESCRITA',
  SNAPSHOT_FALHOU: 'ERR_SNAPSHOT_FALHOU',
  // Ganchos transversais / geração (família ERR_ESTADO_* — B8; SC-ARQ-07, 04 §3).
  ESTADO_GERACAO_NEGADA: 'ERR_ESTADO_GERACAO_NEGADA',
  // Módulo declarado na especificação mas não implementado neste bloco
  // (mantido pela compatibilidade histórica — B0..B8 usaram este código
  // genérico para módulos ainda não iniciados; a família ERR_EXPORT_* (B9)
  // assume os casos específicos do Export Engine a partir desta versão).
  MODULO_NAO_IMPLEMENTADO: 'ERR_MODULO_NAO_IMPLEMENTADO',
  // Export Engine (família ERR_EXPORT_* — B9; 11_EXPORT_ENGINE.md §2/§4).
  // Fail-closed: falha em qualquer etapa de exportação lança um destes
  // códigos nomeados — nunca artefato parcial entregue (11 §2 item 5).
  EXPORT_FORMATO_INVALIDO: 'ERR_EXPORT_FORMATO_INVALIDO',
  EXPORT_ENTRADA_INVALIDA: 'ERR_EXPORT_ENTRADA_INVALIDA',
  // Exporter reconhecido pela arquitetura (11 §3) mas sem implementação
  // nesta versão — caso do DOCX/WhatsApp enquanto o gate G-AR15
  // (DDS1_IMPLEMENTATION_PLAN.md §6) permanecer aberto.
  EXPORT_NAO_IMPLEMENTADO: 'ERR_EXPORT_NAO_IMPLEMENTADO',
  EXPORT_FALHA: 'ERR_EXPORT_FALHA',
});

export function falhar(codigo, mensagem, contexto = {}) {
  throw new SdpError(codigo, mensagem, contexto);
}
