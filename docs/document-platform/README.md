
## Objetivo

Motor de geração de documentos (DDS/SDP): templates, brand layer, render/export/print engine, Document Center e Document Studio.

## Arquitetura

Ver [ARCHITECTURE.md](ARCHITECTURE.md) — documento mestre único de arquitetura do módulo (arquitetura da SDP: DDS, Document Engine, módulos de plataforma, Document Studio; padrão documental de identificação/estrutura/versionamento; histórico de evolução arquitetural pré-SDP). Especificações detalhadas por camada (Stability Contract, Document API, Component Library, Design Tokens, Brand Layer, Render/Template Registry/Placeholder/Export/Print Engine, Smart Layout, SDP Publishing) permanecem como referência válida em [`anexos/`](anexos/).

## Fluxos

- [WORKFLOW.md](WORKFLOW.md) — repositório oficial de modelagem de fluxo/workflow por família de documento (modelo de 20 campos, prova de conceito do módulo "Reuniões", modelagem por biblioteca documental).

## Documentação Oficial

**Mestres — leitura obrigatória para atuar neste módulo:**

- [README.md](README.md) — este documento.
- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura oficial do módulo: DDS, Document Engine, módulos de plataforma, Document Studio, padrão documental de identificação/estrutura/versionamento e a evolução arquitetural que antecedeu a SDP.
- [WORKFLOW.md](WORKFLOW.md) — fluxos/workflow por documento.
- [ADR_INDEX.md](ADR_INDEX.md) — índice das 24 ADRs do módulo (em `adrs/`), incluindo o alerta sobre a colisão de numeração entre a série SDP oficial e a série legada pré-SDP.

**Anexos — referência técnica válida, fora da lista mínima de mestres** (30 documentos em [`anexos/`](anexos/)): especificações detalhadas de cada camada da SDP (`00_INDEX.md`, `02_DDS_STABILITY_CONTRACT.md`, `04_DOCUMENT_API.md`, `05_COMPONENT_LIBRARY.md`, `06_DESIGN_TOKENS.md`, `07_BRAND_LAYER.md`, `08_RENDER_ENGINE.md`, `09_TEMPLATE_REGISTRY.md`, `10_PLACEHOLDER_ENGINE.md`, `11_EXPORT_ENGINE.md`, `12_PRINT_ENGINE.md`, `17_SMART_LAYOUT_ENGINE.md`, `18_SMART_LAYOUT_PROFILES.md`, `19_SDP_PUBLISHING.md`); arquitetura/guia pré-SDP (`DOCUMENT_PLATFORM_ARCHITECTURE.md`, `DOCUMENT_PLATFORM_GUIDE.md`); identidade visual documental (`DOCUMENT_DESIGN_SYSTEM.md`, `DOCE_CUIDADO_BRAND_GUIDE.md`, `DOCE_CUIDADO_CORPORATE_THEME.md`, `PADRAO_TEMPLATE_CORPORATIVO.md`); especificação de produto do Document Center (`DOCUMENT_CENTER_SPEC.md`, `DOCUMENT_CENTER_BPS.md`, `DOCUMENT_CENTER_DEFINITION_OF_DONE.md`) e do Document Studio (`DOCUMENT_STUDIO_BPS.md`, `DOCUMENT_STUDIO_ENCERRAMENTO_DEFINITIVO.md`); mensagens da ISA (`ISA_MENSAGENS.md`); registros de fechamento da SDP (`SDP_CUTOVER_FINAL_ENCERRAMENTO.md`, `SDP_ENCERRAMENTO_OFICIAL.md`, `BASE_ZERO_COLAPSO_HISTORICO.md`); catálogo da biblioteca documental (`CATALOGO_DOCUMENTOS.md`).

## ADRs

Ver [ADR_INDEX.md](ADR_INDEX.md) — as 24 ADRs do módulo vivem em [`adrs/`](adrs/).

## Roadmap

Ver [adrs/ADR-021-roadmap-pos-cutover.md](adrs/ADR-021-roadmap-pos-cutover.md) — sequência oficial de épicos pós-cutover. O inventário da biblioteca documental (seis bibliotecas e os documentos de cada uma) está em [anexos/CATALOGO_DOCUMENTOS.md](anexos/CATALOGO_DOCUMENTOS.md).
