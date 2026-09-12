# SDP — Salutis Document Platform

Plataforma documental do Salutis Care OS. Vive inteiramente em
`apps/web/src/lib/sdp/` e é consumida de fora por um único caminho de import.

A hierarquia de diretórios espelha 1:1 a do
`docs/document-platform/anexos/00_INDEX.md` e a do diagrama
`docs/architecture/document-platform/14_DIAGRAMS/DDS06_ARQUITETURA_GERAL.mermaid`.
A arquitetura é **congelada**: a versão corrente do DDS é a constante
`DDS_VERSION`, em `version.js`, e mudança estrutural incrementa a versão antes
do merge (SC-VER-02/03, ADR-010).

## Estrutura

```
sdp/
├── version.js — fonte única da versão do DDS
├── index.js — porta pública da SDP: reexporta APENAS a Document API
├── dds/ — DDS (aparência) — SC-ARQ-01
│ ├── design-tokens/ — 13 famílias de token (06_DESIGN_TOKENS.md)
│ ├── master-layout/ — geometria única de página (06 §2.8 + 12)
│ ├── component-library/ — componentes semânticos `doc-*` (05)
│ ├── structural-stylesheet/ — regras de caixa das classes `doc-*`
│ └── brand-layer/ — organization_settings → CompanyTheme (07)
├── engine/ — Document Engine (inteligência) — SC-ARQ-01
│ ├── document-api/ — FACHADA ÚNICA (04) — todo consumo externo passa aqui (SC-ARQ-02)
│ ├── placeholder/ — pipeline Resolver→Formatar→Validar→Renderizar (10)
│ ├── validation/ — validação estrutural da árvore (04 §7)
│ ├── formatting/ — formatação por tipoDado/locale (10 §3.2)
│ └── render/ — projeção árvore→renderers HTML e DOCX (08)
├── platform/ — módulos de plataforma sob o Engine
│ ├── template-registry/ — registro/versão/snapshot (09)
│ ├── smart-layout/ — perfis de layout por categoria documental (17)
│ ├── export-engine/ — exporters plugáveis: html, pdf, docx, print, email, whatsapp, api (11)
│ └── print-engine/ — composição paginada SC-PRT-01..06 (12)
└── studio/ — marcador de fronteira: a UI do Studio vive em src/pages|components
 e consome EXCLUSIVAMENTE sdp/index.js (Document API)
```

Os números entre parênteses apontam para os anexos correspondentes em
`docs/document-platform/anexos/`.

## Regras de fronteira (vinculantes)

1. **Import externo permitido**: somente `@/lib/sdp`, que expõe a Document API.
 Import de qualquer caminho interno (`sdp/engine/*`, `sdp/dds/*`,
 `sdp/platform/*`) por código fora de `sdp/` — estático ou dinâmico — é
 violação de SC-ARQ-02.
2. **Collections**: toda collection da SDP usa o prefixo **`sdp_`** e nasce em
 migration própria, separada das legadas — **zero migration destrutiva**
 durante a coexistência com o documental legado.
3. **Nada em `sdp/` importa código legado documental.** A dependência só existe
 no sentido contrário, enquanto o cutover por tipo de documento não termina.
4. Divergência entre especificação e implementação vira proposta de MINOR para
 a versão seguinte do DDS (ADR-006); nunca ajuste silencioso.

## Documental legado que ainda convive com a SDP

- `documentEngine/` não existe mais no código.
- `lib/placeholderResolver.js` continua em uso: `extrairPlaceholders` é
 importado por `ContratoDocumentoEditorModal.jsx` e `ContratoViewModal.jsx`.
- `lib/documentContextBuilder.js` permanece no diretório sem nenhum importador.
