# SDP — Salutis Document Platform · Esqueleto de Módulos (DDS-1 · B0)

> 2026-07-14 · Criado no **B0** do `DDS1_IMPLEMENTATION_PLAN.md`. Arquitetura **congelada** (DDS v1.0). Este diretório espelha 1:1 a hierarquia do `00_INDEX.md` e do diagrama `DDS06_ARQUITETURA_GERAL.mermaid`. **Nenhum módulo contém lógica no B0** — apenas fronteiras declaradas. A lógica entra bloco a bloco (B1+), sempre dentro das fronteiras aqui registradas.

## Estrutura (hierarquia congelada)

```
sdp/
├── version.js — fonte única da versão do DDS (consumida pelo CT-06)
├── index.js — porta pública da SDP: reexporta APENAS a Document API
├── dds/ — DDS (aparência) — SC-ARQ-01
│ ├── design-tokens/ — 13 famílias (06_DESIGN_TOKENS.md) — implementação: B2
│ ├── master-layout/ — geometria única de página (06 §2.8 + 12) — B2/B7
│ ├── component-library/ — 15 componentes semânticos (05) — B4
│ └── brand-layer/ — organization_settings → CompanyTheme (07) — B3
├── engine/ — Document Engine (inteligência) — SC-ARQ-01
│ ├── document-api/ — FACHADA ÚNICA (04) — todo consumo externo passa aqui (SC-ARQ-02/CT-04) — B8
│ ├── placeholder/ — pipeline Resolver→Formatar→Validar→Renderizar (10) — B5
│ ├── validation/ — validação estrutural da árvore (04 §7) — B1
│ ├── formatting/ — formatação por tipoDado/locale (10 §3.2) — B5
│ └── render/ — projeção árvore→renderers (08) — B6
├── platform/ — módulos de plataforma sob o Engine
│ ├── template-registry/ — registro/versão/snapshot (09) — B8
│ ├── export-engine/ — exporters plugáveis (11) — B9
│ └── print-engine/ — composição paginada SC-PRT-01..06 (12) — B7
└── studio/ — marcador de fronteira: a UI do Studio vive em src/pages|components (B12)
 e consome EXCLUSIVAMENTE sdp/index.js (Document API)
```

## Regras de fronteira (vinculantes — DDS v1.0)

1. **Import externo permitido**: somente `@/lib/sdp` (que expõe a Document API). Import de qualquer caminho interno (`sdp/engine/*`, `sdp/dds/*`, `sdp/platform/*`) por código fora de `sdp/` é violação de SC-ARQ-02, detectada pelo CT-04 (B8).
2. **Collections**: toda collection da SDP usa o prefixo **`sdp_`** e nasce em migration própria, separada das legadas — **zero migration destrutiva** durante a coexistência (plano §7-8). Nenhuma collection é criada no B0; os schemas nascem nos blocos B1/B8 conforme `04`/`09`.
3. **Legado intocado**: `documentEngine/`, `placeholderResolver.js`, `documentContextBuilder.js` etc. permanecem funcionais até o cutover homologado por tipo de documento (plano §7). Nada em `sdp/` importa código legado documental.
4. **Contratos executáveis**: `__contracts__/` contém os 13 CTs do `02_DDS_STABILITY_CONTRACT.md` §7. CT ativo falhando **bloqueia merge** (rodam no `npm test` padrão).
5. Divergência de especificação descoberta durante a implementação → registrar proposta para **DDS v1.1+** (ADR-006); nunca ajuste silencioso.

---

> **Nota (2026-08-02, SDP-CLEANUP-001/CONSOLIDATION-001 — NÃO faz parte do conteúdo congelado do B0 acima, é só um ponteiro):** desde então, `documentEngine/` foi fisicamente removido (não existe mais no código) e `documentContextBuilder.js` está confirmado sem nenhum consumidor real em runtime — ver para o estado atual e auditado dessas três referências. O texto congelado acima (regra 3) permanece como registro histórico do B0 e não foi alterado.
