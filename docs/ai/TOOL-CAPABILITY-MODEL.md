# TOOL-CAPABILITY-MODEL.md — Tool Capability Model (Missão 020)

> **NOVO.** Código: `apps/agent-os-core/src/toolRegistry.js` (metadados),
> `apps/agent-runtime/src/isa/isaEntity.js`, `apps/agent-runtime/src/isa/isaOperation.js`
> (classificadores). Testes: (11, inalterados),
> (13),
> (11). Resolve PD-49 (Missão 019) em conjunto com `ISA-TOOL-SELECTION.md`.

## 1. Problema (PD-49)

Antes desta missão, `isaOrchestration.js::escolherToolDeConsulta(agentId)` escolhia sempre a
**primeira** tool `modo:'read'` registrada de um agente, **independentemente do que a mensagem
realmente pedia**. Um agente com 5-6 tools (ICON, IPAD, ICRM) só era, na prática, alcançável pela
sua tool primária via roteamento genérico — as demais exigiam uma chamada explícita
(`chamarTool`/`executarAcaoDeAgente` direto), nunca a ISA.

A causa raiz não era a ausência de um classificador de intenção (`isaIntent.js` já existe desde a
Missão 011) — era a **ausência de qualquer metadado, na própria tool, que dissesse "o que esta
tool faz"** em termos que um classificador pudesse casar. `registrarTool` sabia `modo`
(`'read'|'write'`) e, desde a Missão 016, `recebeIdentidade` — nada que distinguisse
`consultarLead` de `consultarProposta`.

## 2. O modelo — três eixos, todos opcionais, todos aditivos

`toolRegistry.js::registrarTool(agentId, nome, executar, opts)` ganha três novos campos em `opts`,
todos com default `null`:

| Campo | Significado | Exemplo |
|---|---|---|
| `intent` | Um valor de `isaIntent.js::INTENCOES` — a AÇÃO que a tool realiza | `'CONSULTAR'` |
| `entity` | Um código de entidade de negócio, definido pelo próprio agente de domínio — o Tool Registry não valida nem conhece a lista possível | `'LEAD'`, `'CONTRATO'`, `'PACIENTE'` |
| `operation` | Refina `entity` quando MAIS de uma tool do mesmo agente compartilha a mesma entidade | `'CONSULTAR'` (padrão/implícita), `'LOCALIZAR'`, `'STATUS'`, `'VIGENCIA'`, `'PENDENCIAS_DOCUMENTAIS'`, `'PENDENCIAS'`, `'DADOS_AUTORIZADOS'` |

Cada tool registrada também expõe, desde esta missão, um `toolId` somente-leitura — a mesma chave
interna do Map (`${agentId}::${nome}`) — útil para auditoria de candidatas ambíguas
(`isaAudit.js::candidatasAmbiguas`, ver `ISA-TOOL-SELECTION.md` §5).

**Zero mudança para quem não declara os três campos.** Nenhuma chamada existente de `registrarTool`
(IOPS/IESC via `engineTools.js`) passa `intent`/`entity`/`operation` — para elas os três continuam
`null`, byte-a-byte como antes desta missão. Este é o mesmo padrão de compatibilidade aditiva já
usado para `recebeIdentidade` na Missão 016.

## 3. Não são regras de negócio — são dado, não lógica

Nem o Tool Registry, nem os classificadores de entidade/operação (`isaEntity.js`/`isaOperation.js`)
sabem NADA sobre autorização, LGPD, ou qual Service está por trás da tool. `entity`/`operation` são
rótulos descritivos — a mesma filosofia de design de `isaIntent.js::CATALOGO_INTENCOES` (um array
de dado `{ intent, palavrasChave }`, nunca um `if/else` de regras). Adicionar uma entidade nova
(para um agente de domínio futuro) é uma alteração de dado em `isaEntity.js::CATALOGO_ENTIDADES`,
nunca uma alteração de lógica.

## 4. Catálogo de entidades hoje (nenhuma "reservada para o futuro")

`isaEntity.js::ENTIDADES` — 6 códigos, cada um com pelo menos uma tool real que o declara
(enunciado, modo de atuação: "não invente capacidades"):

| Entidade | Domínio | Tool(s) real(is) |
|---|---|---|
| `LEAD` | ICRM | `consultarLead`, `localizarLead`, `consultarStatusLead` |
| `ESTUDO_COMERCIAL` | ICRM | `consultarEstudoComercial` |
| `PROPOSTA` | ICRM | `consultarProposta` |
| `HISTORICO_COMERCIAL` | ICRM | `consultarHistoricoComercial` |
| `CONTRATO` | ICON | `consultarContrato`, `localizarContratos`, `consultarEstado`, `consultarVigencia`, `consultarPendenciasDocumentais` |
| `PACIENTE` | IPAD | `consultarPaciente`, `localizarPaciente`, `consultarStatusPaciente`, `consultarDadosAutorizados`, `consultarPendencias` |

`classificarEntidades(envelope)` (diferente de `isaIntent.js::classificarIntencao`, que para na
PRIMEIRA correspondência) retorna **TODAS** as entidades mencionadas na mensagem — necessário
porque uma mensagem multi-domínio real ("Mostre a proposta e o contrato.", enunciado seção 6)
menciona mais de uma entidade ao mesmo tempo, uma por domínio invocado.

## 5. Catálogo de operações hoje

`isaOperation.js::OPERACOES` — 7 códigos; `CONSULTAR` é a operação padrão/implícita e **nunca
aparece no catálogo de palavras-chave** — ela é a ausência de qualquer operação mais específica
detectada (mesmo racional de `isaIntent.js`: a maioria das mensagens de consulta usa um verbo
simples, sem nenhum aspecto adicional). As demais (`LOCALIZAR`, `STATUS`, `VIGENCIA`,
`PENDENCIAS_DOCUMENTAIS`, `PENDENCIAS`, `DADOS_AUTORIZADOS`) existem porque há, hoje, pelo menos
uma tool real (ver tabela acima) que as declara.

`classificarOperacoes(envelope)` também retorna TODAS as operações mencionadas (mesmo racional de
`classificarEntidades`) — a desambiguação de qual usar quando mais de uma aparece é
responsabilidade de `isaToolSelection.js` (`ISA-TOOL-SELECTION.md`), nunca do classificador.

## 6. Quem preenche esses metadados

Cada agente de domínio, no seu próprio arquivo de registro de tools (`iconTools.js`,
`ipadTools.js`, `icrmTools.js`) — nunca a ISA, nunca o Tool Registry. A ISA só CONSOME o metadado
já declarado; ela não decide o que uma tool "é". Isso preserva a separação de responsabilidade já
em vigor desde a Missão 007: o Tool Registry é catálogo/allowlist, o agente de domínio é dono do
significado de suas próprias tools.
