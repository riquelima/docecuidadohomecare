# 08 — RENDER ENGINE · Especificação do Motor de Renderização

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação. Cláusulas: SC-ARQ-03 (árvore semântica), SC-ARQ-04 (Engine agnóstico ao renderer), SC-ARQ-05..06 (Brand obrigatória), SC-DS-01..04, ADR-004/005/011.

---

## 1. Papel

O Render Engine é o módulo do Document Engine que **projeta** a árvore semântica em formatos concretos. Ele é o único ponto onde árvore semântica, DDS (tokens + Master Layout + Component Library) e CompanyTheme se encontram para produzir saída visual.

Princípio central: **a árvore é a fonte da verdade; toda saída é projeção descartável e regenerável** (ADR-011). Nenhuma projeção é armazenada como fonte; re-renderizar a mesma árvore com o mesmo DDS e o mesmo CompanyTheme produz resultado idêntico (determinismo — base da suíte-sentinela, SC-GLD-02).

## 2. Fluxo oficial

```
Semantic Document (árvore validada + contexto resolvido)
 ↓
 Render Engine
 (árvore × Component Library × Master Layout × tokens × CompanyTheme)
 │
 ├─► HTML ───► TipTap (edição no Studio — consumidor, ADR-004) · Export (Email/HTML)
 ├─► Print ───► Print Engine (composição paginada nativa)
 │ └─► PDF (Export Engine empacota a composição paginada — ver §4)
 ├─► DOCX ───► Export Engine (alvo: OOXML real)
 └─► API ───► entrega programática (árvore ou projeção sob demanda)
```

Leitura do fluxo (redação DDS-0.7A, achados AR-03/AR-10): todas as projeções derivam **em leque** da mesma árvore — nunca uma da outra. **Exceção única e deliberada**: o PDF, por ser formato paginado, é o **empacotamento** da composição paginada do Print Engine pelo Export Engine — existe **um único compositor paginado** na SDP (SC-PRT-07); um segundo paginador reproduziria o risco 4 da DDS-0. A homologação da DDS-1 valida a fidelidade dessa cadeia, não reabre o caminho.

## 3. Responsabilidades

1. **Resolução de projeção**: percorrer a árvore e, para cada nó, aplicar a definição do componente na Component Library (aparência única, SC-DS-03).
2. **Aplicação do Master Layout**: envolver o conteúdo na geometria única de página (família Page) com áreas de cabeçalho/rodapé.
3. **Resolução de tokens**: converter referências nomeadas em valores — estruturais do DDS, de identidade do CompanyTheme. Saída não contém valor visual sem origem em token (CT-02).
4. **Resolução de slots de marca**: preencher DocHeader/DocFooter/Cover/SignatureBlock com o CompanyTheme. Sem CompanyTheme → `ERR_BRAND_AUSENTE` (SC-ARQ-05).
5. **Numeração e referências**: numeração hierárquica de seções, referências cruzadas internas.
6. **Contrato com renderers**: entregar a cada renderer uma representação resolvida (árvore + estilos computados por nó) — o renderer só traduz para seu formato.
7. **Registro de renderização**: versão do DDS, versão do template, referência de marca — insumo de rastreabilidade e da suíte-sentinela.

## 4. Renderers plugáveis (portas)

| Renderer | Consumidor | Natureza |
|---|---|---|
| **HTML** | Studio (preview/edição via TipTap), Export (Email/HTML) | projeção contínua ou paginada |
| **Print** | Print Engine | projeção paginada nativa (@page — comportamento especificado em `12_PRINT_ENGINE.md`) |
| **DOCX** | Export Engine | OOXML real como alvo (substitui ".doc" Word-HTML — débito item 24; ver `11_EXPORT_ENGINE.md`) |

**PDF não é renderer** (correção DDS-0.7A, achado AR-03): o PDF é produzido pelo Export Engine **empacotando a composição paginada do Print Engine** (`11_EXPORT_ENGINE.md` §3, `12_PRINT_ENGINE.md` §8) — não existe segundo paginador (SC-PRT-07). Substitui html2canvas+jsPDF (screenshot sem paginação real, risco 4).

Contrato de plugabilidade (SC-ARQ-04): adicionar/trocar renderer não altera Engine nem árvore; todo renderer consome o mesmo contrato de entrada (`DocumentoRenderizavel`: árvore validada + tokens resolvidos + CompanyTheme + versão DDS); renderer que não suporta um comportamento semântico (ex.: `PageBreak` em HTML contínuo) o ignora **com registro**, nunca silenciosamente; nenhum renderer injeta estilo próprio fora do DDS.

## 5. TipTap como consumidor (ADR-004)

O TipTap **não é** fonte da verdade nem formato de persistência. Ciclo de edição: árvore semântica → projeção de edição (mapeamento nó↔nó para o modelo do editor) → edição → conversão de volta para árvore → validação estrutural → persistência da **árvore**. Elimina o incidente mig 119 (serialização TipTap destruindo classes `doc-*`): não há classes a destruir, pois o editor nunca manipula a projeção final. Nós sem correspondência de edição são apresentados como blocos atômicos não editáveis. Persistir HTML do editor é violação (CT-07).

## 6. O que o Render Engine nunca faz

Armazenar projeções como fonte (CT-07) · conter valores visuais próprios (CT-02) · conhecer empresa (CT-03) · depender de renderer específico (SC-ARQ-04) · renderizar sem CompanyTheme (SC-ARQ-05) · executar lógica de negócio/workflow (SC-ARQ-01).

---

**Validação DDS-0.6**: fluxo idêntico ao exigido pelo prompt DDS-0.6 e ao `14_DIAGRAMS/DDS06_FLUXO_RENDERIZACAO.mermaid`; coerente com ADR-004/005/011 e SC-ARQ-03..06; nenhuma implementação.
