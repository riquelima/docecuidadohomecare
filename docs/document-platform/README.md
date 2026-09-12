
## Objetivo

Motor de geração de documentos (DDS/SDP): templates, brand layer, render/export/print engine, Document Center e Document Studio.

## Arquitetura

Ver [ARCHITECTURE.md](ARCHITECTURE.md) — documento mestre único de arquitetura do módulo (arquitetura da SDP: DDS, Document Engine, módulos de plataforma, Document Studio; padrão documental de identificação/estrutura/versionamento; histórico de evolução arquitetural pré-SDP). Especificações detalhadas por camada (Stability Contract, Document API, Component Library, Design Tokens, Brand Layer, Render/Template Registry/Placeholder/Export/Print Engine, Smart Layout, SDP Publishing) permanecem como referência válida em [`anexos/`](anexos/).

## Fluxos

- [WORKFLOW.md](WORKFLOW.md) — repositório oficial de modelagem de fluxo/workflow por família de documento (modelo de 20 campos, prova de conceito do módulo "Reuniões", modelagem por biblioteca documental).

## Documentação Oficial

**Mestres — leitura obrigatória para atuar neste módulo:**

- [README.md](README.md) — este documento.
- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura oficial (promovido de `03_DDS_ARCHITECTURE.md`; consolida também `00_INDEX.md`, `consolidado/PADRAO_DOCUMENTAL.md`, `consolidado/TEMPLATE_MESTRE.md` e o histórico de `consolidado/DOCUMENT_ENGINE_2_0_PROPOSTA.md`/`consolidado/PLANO_MIGRACAO_DOCUMENT_PLATFORM.md`).
- [WORKFLOW.md](WORKFLOW.md) — fluxos/workflow por documento (promovido de `DOCUMENT_WORKFLOW_REPOSITORY.md`).
- BACKLOG.md — roadmap/backlog do módulo (consolida `CATALOGO_DOCUMENTOS.md` e `consolidado/PROPOSTA_ARQUITETURA_DMS.md`; resume o roadmap oficial de `ADR-021`).
- [ADR_INDEX.md](ADR_INDEX.md) — índice de todas as 23 ADRs do módulo (hoje em `adrs/`), incluindo alerta sobre a colisão de numeração entre a série SDP oficial e a série legada pré-SDP.

**Anexos — referência técnica válida, não obsoleta, apenas fora da lista mínima de mestres** (31 documentos em [`anexos/`](anexos/), conteúdo preservado sem alteração): especificações detalhadas de cada camada da SDP (`00_INDEX.md`, `02_DDS_STABILITY_CONTRACT.md`, `04_DOCUMENT_API.md`, `05_COMPONENT_LIBRARY.md`, `06_DESIGN_TOKENS.md`, `07_BRAND_LAYER.md`, `08_RENDER_ENGINE.md`, `09_TEMPLATE_REGISTRY.md`, `10_PLACEHOLDER_ENGINE.md`, `11_EXPORT_ENGINE.md`, `12_PRINT_ENGINE.md`, `17_SMART_LAYOUT_ENGINE.md`, `18_SMART_LAYOUT_PROFILES.md`, `19_SDP_PUBLISHING.md`); arquitetura/guia pré-SDP (`DOCUMENT_PLATFORM_ARCHITECTURE.md`, `DOCUMENT_PLATFORM_GUIDE.md`); identidade visual documental (`DOCUMENT_DESIGN_SYSTEM.md`, `DOCE_CUIDADO_BRAND_GUIDE.md`, `DOCE_CUIDADO_CORPORATE_THEME.md`, `PADRAO_TEMPLATE_CORPORATIVO.md`); especificação de produto do Document Center (`DOCUMENT_CENTER_SPEC.md`, `DOCUMENT_CENTER_BPS.md`, `DOCUMENT_CENTER_DEFINITION_OF_DONE.md`) e do Document Studio (`DOCUMENT_STUDIO_BPS.md`, `DOCUMENT_STUDIO_ENCERRAMENTO_DEFINITIVO.md`); mensagens da ISA (`ISA_MENSAGENS.md`); registros de encerramento/cutover/cleanup (`SDP_CLEANUP_001_CONSOLIDACAO.md`, `SDP_CUTOVER_FINAL_ENCERRAMENTO.md`, `SDP_ENCERRAMENTO_OFICIAL.md`, `BASE_ZERO_COLAPSO_HISTORICO.md`); catálogo de status de documentos (`CATALOGO_DOCUMENTOS.md`, conteúdo já fundido em `BACKLOG.md`).

## ADRs

Ver [ADR_INDEX.md](ADR_INDEX.md) — todas as 23 ADRs vivem hoje em [`adrs/`](adrs/).

## Roadmap

Ver BACKLOG.md — roadmap oficial pós-cutover (resumo de `adrs/ADR-021-roadmap-pos-cutover.md`), status de implantação do catálogo de documentos, e proposta não decidida do DMS de anexos.
