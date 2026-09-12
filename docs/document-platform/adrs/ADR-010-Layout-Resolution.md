# ADR-010 — Layout Resolution (arquitetura de acesso a `layouts_documento`)

- **Status**: Aceito
- **Data**: 2026-07-13
- **Decisores**: William (product owner) + auditoria técnica (3 rodadas: correção definitiva → design de arquitetura com 4 ajustes → auditoria read-only de conformidade)
- **Referências**: `docs/document-platform/anexos/DOCUMENT_PLATFORM_GUIDE.md`, `documentEngine/layoutService.js`, `documentEngine/layoutRepository.js`, `documentEngine/layoutValidator.js`, `documentEngine/constants.js`, `services/layoutsDocumentoService.js`

## Contexto

Um alerta intermitente ("Configuração documental inconsistente — Nenhum
layout ativo encontrado / Nenhum layout marcado como padrão") aparecia e
desaparecia sem padrão aparente na tela Modelos. Investigação forense
(instrumentação temporária, análise de bootstrap main.jsx→App.jsx→
AuthProvider→GestaoDocumentosPage, git forensics) provou a causa raiz:
`layoutValidator.js` executava uma validação **no carregamento do módulo
ES**, antes de qualquer autenticação/mount do React, escrevendo o
resultado num cache de módulo **permanente** (nunca invalidado). Duas
chamadas concorrentes (o auto-run + a chamada explícita da página) podiam
gravar no cache em ordens diferentes a cada sessão do navegador — só um
reload completo da página resetava o estado.

A correção inicial (remover side effect + remover cache por completo) foi
avaliada como não-escalável para uma plataforma que terá múltiplos
consumidores futuros (Contratos, Documento Vivo, Propostas, PAD,
Relatórios, Exportações, Dashboard Documental) — consultar o banco a cada
chamada não é arquitetura aceitável. Foi então desenhada e aprovada (com 4
ajustes do product owner) a arquitetura em camadas descrita abaixo.

## Decisão

### 1. Quem pode consultar layouts (leitura agregada, para validação/alerta)

Fluxo único e obrigatório:

```
Consumidor (hoje: GestaoDocumentosPage)
 → DocumentEngine.verificarLayouts() [fachada pública, nome preservado]
 → LayoutService.ensureValid() [cache TTL + dedupe de concorrência]
 → LayoutRepository.listarLayoutsAtivos()
 → layoutsDocumentoService.listarAtivos()
 → PocketBase (layouts_documento / pbc_doc_layouts)
```

Nenhuma camada pode pular a seguinte. `LayoutService` nunca fala com
PocketBase; `LayoutRepository` nunca implementa cache/regra de negócio;
`layoutsDocumentoService` é o único arquivo com `pb.collection('layouts_documento')`.

### 2. Quem valida layouts

Exclusivamente `layoutValidator.js` (`avaliarLayout(layout)`). É uma
função pura — sem I/O, sem cache, sem estado — usada em dois pontos
legítimos: a varredura agregada (`LayoutService.consultarEValidar`) e a
checagem pontual de um layout específico antes de aplicá-lo numa geração
real (`DocumentEngine._aplicarLayout`). Nenhum outro validador de
layout/CSS pode existir no sistema (`validarLayout`, `checkLayout`,
`validarCSS` e variantes são proibidos).

### 3. Quem aplica layouts (geração real de documento)

`DocumentEngine._aplicarLayout()`, chamado por `generate()` e por
`materializarContratoDocumento()`. Busca o layout específico (por
`layout_id` do template, ou o padrão como fallback) via
`LayoutRepository.buscarLayoutPorId()`/`buscarLayoutPadrao()` — nunca
`pb.collection()` direto — e valida com `avaliarLayout()` antes de
aplicar, lançando erro explícito (`isLayoutConfigError`) se o layout
estiver malformado, em vez de gerar um documento silenciosamente sem
identidade visual (lição do incidente 2026-07-11).

Este caminho é **intencionalmente independente do cache** de
`LayoutService`: é uma checagem síncrona por-documento, não uma validação
agregada informativa. Os dois caminhos coexistem por design — não é
duplicação de acesso a dados (ambos passam pelo mesmo `LayoutRepository`),
é separação de propósito (validação preventiva agregada vs. checagem
bloqueante pontual).

### 4. Quem invalida o cache

Exclusivamente `DocumentEngine.invalidateLayouts()`, que delega a
`LayoutService.invalidate()`. Nenhum consumidor externo conhece
`LayoutService` nem suas variáveis internas (`cacheResultado`,
`cacheExpiraEm`, `promiseEmVoo`) — são estado privado de um único arquivo.

### 5. Quem pode acessar o banco diretamente

Regra geral: **proibido** qualquer componente/service/engine acessar
`layouts_documento`/`pbc_doc_layouts` via `pb.collection(...)` fora de
`layoutsDocumentoService.js`.

**Exceções expressamente aceitas** (auditadas e documentadas, não
brechas):

- `layoutsDocumentoService.js` — é o DAL oficial da collection; é o único
 arquivo autorizado a chamar `pb.collection('layouts_documento')`.
- `TemplateFormModal.jsx` — consulta administrativa (`listarAtivos()`/
 `buscarPadrao()`) para popular o dropdown de seleção de layout no
 formulário de Template. Não participa de cache, validação agregada,
 fallback de geração nem invalidação — é leitura simples de listagem
 para UI de configuração, fora do fluxo de geração/validação documental.

Qualquer novo código que acesse a collection fora desses dois pontos
nasce em violação desta ADR e deve ser corrigido antes do merge.

## Ciclo de vida do cache (resumo, ver `layoutService.js` para detalhe)

| Evento | Efeito |
|---|---|
| Primeira chamada de `ensureValid()` na sessão | Dispara 1 consulta real, grava resultado + expiração |
| Chamada dentro do TTL (`LAYOUT_CACHE_TTL_MS`, `constants.js`, hoje 60s) | Reaproveita o cache, zero consulta nova |
| Chamadas concorrentes com cache frio | Todas recebem a mesma Promise em voo — exatamente 1 consulta real |
| TTL expira | Próxima chamada dispara consulta fresca (expiração lazy, sem timer) |
| `DocumentEngine.invalidateLayouts()` chamado | Cache zera antes do TTL — próxima chamada é sempre fresca |

## Consequências

- Elimina definitivamente a classe de bug do alerta intermitente: não há
 mais side effect de import, nem cache sem dono/ciclo de vida.
- Qualquer novo consumidor (Documento Vivo, PAD, Workflow, Relatórios,
 Exportações, Dashboard Documental) integra com uma única chamada
 (`DocumentEngine.verificarLayouts()`), sem nova infraestrutura.
- TTL ajustável em um único ponto (`constants.js`), sem tocar lógica.
- Auditoria de código (`grep` por `pb.collection('layouts_documento'`/
 `'pbc_doc_layouts'`) permanece um teste de conformidade trivial contra
 esta ADR a qualquer momento futuro.

## Dívida técnica registrada (não bloqueia esta ADR)

A decisão "se o template não tem `layout_id`, buscar o layout padrão"
está duplicada em dois pontos de `documentEngine/index.js` (o manifesto
de `materializarContratoDocumento()` e `_aplicarLayout()`) — ambos
delegam a mesma consulta ao `LayoutRepository`, mas a *lógica de decisão*
em si não está unificada num único ponto. Registrado em
 para refatoração futura
pós-Go-Live; não é um bug, é uma oportunidade de consolidação.
