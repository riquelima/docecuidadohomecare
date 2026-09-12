/**
 * SDP — Fonte única da versão do DDS (SC-VER-01..05 · ADR-010).
 *
 * Regras:
 * - Esquema MAJOR.MINOR (SC-VER-02). Sem PATCH (ADR-010, alternativa rejeitada 2).
 * - Toda alteração estrutural incrementa a versão ANTES do merge (SC-VER-03),
 *   com aprovação do PO + entrada no SDP_CHANGELOG.md + regeneração da
 *   suíte-sentinela (SC-VER-04).
 * - O CT-06 (__contracts__/ct-06-versionamento.test.js) trava a coerência
 *   entre esta constante e o SDP_CHANGELOG.md.
 *
 * DDS v1.0 congelada em 2026-07-14. DDS v1.1 (MINOR, 2026-07-17): extensão
 * aditiva "Biblioteca Documental Premium" — 4 componentes novos (MetadataBar,
 * ApprovalBlock, Watermark, ConfidentialityBanner) + refinamento do Section
 * (selo numerado). DDS v1.2 (MINOR, 2026-07-17): "SDP Configuration — Fase 1"
 * — padrão definitivo de cabeçalho/rodapé (DocHeader/DocFooter estendidos com
 * props opcionais e aditivas: documento/categoria no cabeçalho; documento/
 * dataGeracao em rodapé de 3 colunas) + Smart Layout Profiles configurados.
 * Zero remoção/quebra da API v1.0/v1.1 — ver SDP_CHANGELOG.md.
 */
export const DDS_VERSION = '1.2';

/** Caminho oficial do changelog, relativo à raiz do repositório. */
// TEST-STABILIZATION-001 (2026-08-05): caminho corrigido. O prefixo
// "architecture/" ficou stale desde a reorganização de documentação por
// módulo funcional (CLEAN-001A, commit ad876b4) — o changelog real vive em
// `docs/document-platform/historico/SDP_CHANGELOG.md` desde então (também
// confirmado por CLEAN-001B/CLEAN-FINAL). Nenhum outro consumidor desta
// constante além de `ct-06-versionamento.test.js` foi encontrado no
// código-fonte, então esta correção não tem efeito funcional — apenas
// reaponta um contrato de teste para o local real do documento.
export const SDP_CHANGELOG_PATH = 'docs/document-platform/historico/SDP_CHANGELOG.md';
