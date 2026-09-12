> **Conteúdo consolidado em:** [ARCHITECTURE.md](../ARCHITECTURE.md) §9. Este arquivo é preservado apenas para rastreabilidade/histórico — não é mais fonte oficial.

# SDP — Salutis Document Platform · Repositório Documental Oficial

> 2026-07-13 · Codinome oficial: **SDP** (arquitetura: "Document Platform"). Este diretório é a documentação modular da plataforma documental — mesmo padrão do restante do Salutis Care OS. **Fase atual: DDS-1 (implementação). Arquitetura CONGELADA em 2026-07-14 — contrato oficial DDS v1.0 (homologação do PO registrada em `DDS0_7A_CONSISTENCY_REVIEW.md`). Nenhuma alteração estrutural na v1.0; necessidades novas → registro para DDS v1.1+. Cronograma técnico: `DDS1_IMPLEMENTATION_PLAN.md`.**

## Hierarquia congelada

```
Salutis Care OS
└── SDP — Salutis Document Platform
 ├── DDS (aparência): Design Tokens · Master Layout · Component Library (v1.1, 19 componentes) · Brand Layer
 ├── Document Engine (inteligência): Document API · Placeholder · Validation · Formatting · Render
 ├── Template Registry · Export Engine · Print Engine · Smart Layout Engine (DDS-2 Sprint 2)
 └── Document Studio (interface — mero consumidor)
```

## Estrutura deste repositório (preenchida fase a fase)

00_INDEX · 01_VISION (reservado — sem fase atribuída; conteúdo de visão consolidado no 00_INDEX e no 03) · 02_DDS_STABILITY_CONTRACT · 03_DDS_ARCHITECTURE · 04_DOCUMENT_API · 05_COMPONENT_LIBRARY · 06_DESIGN_TOKENS · 07_BRAND_LAYER · 08_RENDER_ENGINE · 09_TEMPLATE_REGISTRY · 10_PLACEHOLDER_ENGINE · 11_EXPORT_ENGINE · 12_PRINT_ENGINE · 13_ADR/ · 14_DIAGRAMS/ · 15_HOMOLOGATION/ · 16_BRAND_ASSETS/ (DDS v1.1) · 17_SMART_LAYOUT_ENGINE (DDS-2 Sprint 2) · 18_SMART_LAYOUT_PROFILES (SDP Configuration — Fase 1, DDS v1.2) · 19_SDP_PUBLISHING (Template Registry Publisher — Contrato/Proposta migrados para Smart Layout v1.2, dentro da v1.2) · DDS2_DOCUMENT_STUDIO_SPEC (design de produto — módulo de autoria/publicação de templates, sem código) · DOCUMENT_CENTER_SPEC (design de produto — módulo de geração/consulta de documentos para uso diário, sem código; distinto do Document Studio, ver §0 do documento) · DOCUMENT_CENTER_DEFINITION_OF_DONE (checklist de governança — DoD-01 a 07 — para toda Sprint futura do módulo) · 13_ADR/ADR-014-document-center + DOCUMENT_CENTER_BPS (Document Center — Baseline SDP-4 congelada: decisão arquitetural e visão funcional do módulo de documentos gerados) · 13_ADR/ADR-015-document-studio + DOCUMENT_STUDIO_BPS (Document Studio — Baseline SDP-5 congelada: decisão arquitetural e visão funcional do módulo de autoria de templates) · ARCHITECTURE_OVERVIEW (mapa consolidado da plataforma documental — DDS + Document API + Registry + Publisher + Document Studio + Document Center — não redefine nenhuma decisão, apenas consolida)

## Fases e gates (sequência DEFINITIVA — sem novas camadas)

| Fase | Entrega | Gate |
|---|---|---|
| **DDS-0** | Matriz de impacto do legado (artefato · consumidores por grep · Remover/Manter/Migrar · justificativa) + diagrama | aprovação do PO |
| **DDS-0.5** | `02_DDS_STABILITY_CONTRACT.md` (incl. REGRA FUNDAMENTAL: SDP agnóstico à empresa — Brand Layer/CompanyTheme; contratos executáveis) | aprovação do PO |
| **DDS-0.6** | Especificação completa (docs 03–12 + 11 ADRs incl. **ADR-011 Documento como Árvore Semântica** — HTML é só renderer) | aprovação do PO |
| **DDS-0.7** | Architecture Review adversarial (`DDS0_7_ARCHITECTURE_REVIEW.md` — 26 achados; aprovação parcial do PO) | aprovação do PO |
| **DDS-0.7A** | Document Consistency Review (`DDS0_7A_CONSISTENCY_REVIEW.md` — correção exclusivamente documental dos achados; zero decisão arquitetural nova) | **CONGELAMENTO — efetivado em 2026-07-14 (DDS v1.0)** |
| **DDS-1** | Implementação por blocos homologados conforme `DDS1_IMPLEMENTATION_PLAN.md` (Ata v1.0 = primeiro consumidor; homologação visual via Chrome) — **AUTORIZADA pelo PO em 2026-07-14** | por bloco |

## Disciplina de execução (PO, 2026-07-13 — fim dos prompts de arquitetura)

Deste ponto em diante: **só execução**, fase → homologação → próxima fase. Debate arquitetural apenas se surgir problema realmente estrutural. Ao fim da DDS-1, criar **`SDP_CHANGELOG.md`** (versão · data · alterações · ADRs afetados · componentes criados/alterados · tokens adicionados · contratos modificados · impacto em templates · impacto em compatibilidade) — mantido a cada versão da SDP dali em diante.

## Princípios já decididos (vinculantes)
Specification First · nenhum template com CSS próprio · todo valor visual é token · SDP nunca conhece empresa · árvore semântica é a fonte da verdade (renderers só projetam) · Regra de Ouro: remoção só com evidência de consumo zero ou substituição completa · versionamento próprio (DDS v1.0 → v1.x) com trava executável · suíte-sentinela (Ata/Contrato/Proposta/PAD/Recibo) regenerada a cada mudança de componente.
