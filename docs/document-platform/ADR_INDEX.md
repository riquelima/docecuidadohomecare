# ADR_INDEX — Document Platform

> Índice de todas as Architecture Decision Records (ADRs) do módulo `document-platform`.

## Atenção — colisão de numeração entre duas séries distintas

Este módulo acumula ADRs de **duas séries independentes**, resultado da fusão física de documentação de fases diferentes do projeto. Isso produz **dois arquivos `ADR-008` e dois arquivos `ADR-010`** — não é erro de digitação, são documentos diferentes com o mesmo número de série:

- **Série SDP oficial** (`13_ADR/` no repositório original, 2026-07-14 em diante) — ADR-001 a ADR-022, numeração contínua e vinculante, citada por `ARCHITECTURE.md`.
- **Série legada pré-SDP** (`docs/architecture/` no repositório original, 2026-07-13) — `ADR-008-Biblioteca-Corporativa-Documental.md` e `ADR-010-Layout-Resolution.md`, citadas por `anexos/DOCUMENT_PLATFORM_GUIDE.md`, numeração própria e não relacionada à série SDP.

## Série SDP oficial (13_ADR/)

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-001](adrs/ADR-001-dds-independente-da-empresa.md) | DDS Independente da Empresa | Aceito | REGRA FUNDAMENTAL: DDS e Engine 100% agnósticos à empresa; identidade só via Brand Layer. |
| [ADR-002](adrs/ADR-002-brand-layer-obrigatoria.md) | Brand Layer Obrigatória | Aceito | Toda identidade visual/institucional entra exclusivamente pela Brand Layer/CompanyTheme. |
| [ADR-003](adrs/ADR-003-templates-sem-css.md) | Templates Sem CSS | Aceito | Nenhum template declara CSS, classe própria ou estilo inline. |
| [ADR-004](adrs/ADR-004-tiptap-como-consumidor.md) | TipTap Como Consumidor | Aceito | TipTap opera como consumidor da árvore semântica, nunca persiste HTML. |
| [ADR-005](adrs/ADR-005-engine-agnostico-ao-renderer.md) | Document Engine Agnóstico ao Renderer | Aceito | Trocar/adicionar renderer não altera o Engine. |
| [ADR-006](adrs/ADR-006-specification-first.md) | Specification First | Aceito | Nenhuma linha de código antes do congelamento pós-DDS-0.7. |
| [ADR-007](adrs/ADR-007-contratos-executaveis.md) | Contratos Executáveis | Aceito | Cada regra estrutural (CT-01..CT-13) tem proteção executável declarada. |
| [ADR-008](adrs/ADR-008-print-first.md) | Print First | Aceito | O documento A4 paginado é o caso de projeto primário da plataforma. |
| [ADR-009](adrs/ADR-009-componentes-reutilizaveis.md) | Componentes Reutilizáveis | Aceito | Componentes semânticos reutilizáveis em N templates, catalogados na Component Library. |
| [ADR-010](adrs/ADR-010-versionamento-do-dds.md) | Versionamento do DDS | Aceito | Esquema MAJOR.MINOR com trava executável para o DDS. |
| [ADR-011](adrs/ADR-011-documento-como-arvore-semantica.md) | Documento como Árvore Semântica | Aceito | Árvore semântica é a fonte da verdade; HTML/PDF/DOCX são projeções. |
| [ADR-012](adrs/ADR-012-biblioteca-documental-premium-v1.1.md) | Biblioteca Documental Premium (DDS v1.1) | Aceito | Reaproveitamento antes de criação; catálogo estendido de 15 para 19 componentes. |
| [ADR-013](adrs/ADR-013-semantica-do-historico-de-versoes.md) | Semântica do Histórico de Versões do Template Registry | Aceita | Precisa a implementação de CT-09 (snapshot-antes-de-update) sem alterar cláusulas SC-*. |
| [ADR-014](adrs/ADR-014-document-center.md) | Document Center | Aceita | Decisões arquiteturais do módulo de consulta/geração de documentos no dia a dia (Baseline SDP-4). |
| [ADR-015](adrs/ADR-015-document-studio.md) | Document Studio | Aceita | Decisões arquiteturais do módulo de autoria/publicação de templates (Baseline SDP-5). |
| [ADR-016](adrs/ADR-016-document-center-inteligente.md) | Document Center Inteligente (Fase 3) | **Proposta — aguardando aprovação** | Visão funcional completa em `anexos/`. Não está em vigor. |
| [ADR-017](adrs/ADR-017-revisao-arquitetural-fase-3.md) | Revisão Arquitetural da Fase 3 | **Proposta — aguardando aprovação** | Complementa/corrige ADR-016 (append-only, não substitui). |
| [ADR-018](adrs/ADR-018-congelamento-conceitual-fase-3.md) | Congelamento Conceitual da Fase 3 | **Proposta — aguardando aprovação** | Complementa ADR-016/017. |
| [ADR-019](adrs/ADR-019-document-projection-unica-fonte-leitura.md) | Document Projection como Única Fonte de Leitura | **Proposta — aguardando aprovação** | Formaliza arquitetura já implementada (Fases 4/5A/5B do Document Center). |
| [ADR-020](adrs/ADR-020-documento-vivo-excecao-arquitetural.md) | Documento Vivo — Exceção Arquitetural Legítima | Aceita | `contratos_documento`/Editor Contratual não é legado a eliminar; é exceção arquitetural reconhecida. |
| [ADR-021](adrs/ADR-021-roadmap-pos-cutover.md) | Roadmap Pós-Cutover | Aceita | Sequência oficial EPIC-021 → EPIC-022 → EPIC-023 (governança de roadmap, não de arquitetura). Resumo em `BACKLOG.md` §1. |
| [ADR-022](adrs/ADR-022-convencao-ordinal-migrations.md) | Convenção de Nomenclatura de Migrations PocketBase | Aceita | Timestamp do nome do arquivo ordena a aplicação; ordinal é só rótulo humano. Documenta a colisão dos dois arquivos `_210_` (domínios diferentes) e por que nenhum dos dois precisa ser renomeado — achado da reconciliação SDP-PO-014A §2. |

## Série legada pré-SDP (docs/architecture/, numeração própria)

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-008-Biblioteca-Corporativa-Documental](adrs/ADR-008-Biblioteca-Corporativa-Documental.md) | Biblioteca Corporativa Documental como Fonte Única de Componentes Reutilizáveis | Ver arquivo (não segue o mesmo cabeçalho padronizado da série SDP) | Base arquitetural de `componentes_documentais` — conteúdo reutilizável (cláusulas, blocos, tabelas) citado por `anexos/DOCUMENT_PLATFORM_GUIDE.md` §1/§6. |
| [ADR-010-Layout-Resolution](adrs/ADR-010-Layout-Resolution.md) | Layout Resolution (arquitetura de acesso a `layouts_documento`) | Aceito (2026-07-13) | Estratégia de resolução/cache de layout do pipeline legado pré-SDP. |

## Como usar este índice

- Para arquitetura vigente e vinculante do módulo, ver `ARCHITECTURE.md`.
