# ISA Capability Catalog — Missão 038

> Documenta o módulo `apps/agent-runtime/src/isa/isaCapabilityCatalog.js` (implementado nesta
> missão, seção 6 do enunciado: "IMPLEMENTAR um **Capability Catalog**"). Schema conceitual em
> `ISA-ENTERPRISE-CAPABILITY-MODEL.md` (Missão 037C); este documento cobre a implementação real.

## 1. O que é (e o que não é)

Um **agregador read-only de introspecção**, não um novo registro. Ele lê os três registros já
existentes e testados — `agentRegistry.js` (agentes), `toolRegistry.js` (tools/capacidades TOOL) e
`isaWorkflowRegistry.js` (capacidades WORKFLOW, via `listarCapacidades`, que já existia antes
desta missão) — e retorna uma visão unificada e congelada (`Object.freeze`, profundo). Nunca é
chamado por `isaCore.js` ou por qualquer código de decisão: é puramente para consulta/observabilidade
(dashboards, auditoria, futura tela de administração). Isso evita exatamente o risco que o
enunciado da Missão 037C already havia identificado e a Missão 038 (seção 33) proíbe: duplicar a
fonte de verdade da governança.

## 2. API

Três funções puras, sem efeitos colaterais, sem estado próprio:

- `gerarCatalogoAgentes` — `listarAgentes` com, para cada agente, `tools: listarToolsDoAgente(id)`
 aninhadas (`[]` se o agente não tiver tools registradas — nunca `undefined`).
- `gerarCatalogoWorkflows` — achatamento de `listarCapacidades`; cada entrada expõe
 `missionId`, `capability` (ou o registro completo, quando existir).
- `gerarCatalogoCapabilities` — a visão unificada TOOL+WORKFLOW no schema de
 `ISA-ENTERPRISE-CAPABILITY-MODEL.md` §3: `id`, `tipo` (`TOOL`|`WORKFLOW`), `agentId`, `domain`,
 `entity`, `operation`, `intent`, `currentStatus`, `targetStatus`, `risk`, `autonomy`, `approval`,
 `dependencies`, `knowledgeSource`, `integrationRequirements`.

## 3. Invariantes de segurança/qualidade (verificados por teste)

1. **Nunca inventa dado.** Um registro sem `risk` aparece com `risk: null` — nunca um valor
 assumido. Linhas TOOL sempre têm `risk: null` (o Tool Registry não modela risco; só o Workflow
 Registry e o `ISA-RISK-MODEL.md` fazem isso) e herdam `autonomy` diretamente do agente dono.
2. **Reflexo exato dos registros de origem** — nenhuma transformação além de leitura+achatamento;
 registro vazio nos registros de origem produz catálogo vazio (`[]`), nunca erro nem dado
 fictício.
3. **Imutabilidade profunda** — toda saída é `Object.freeze` em todos os níveis (tentativa de
 mutação silenciosamente ignorada em modo não-estrito, lançando em modo estrito — comportamento
 padrão do JS, coberto por teste).
4. **Idempotência** — duas chamadas consecutivas com o mesmo estado de registro produzem saída
 idêntica (sem cache, sem side effect cumulativo).
5. **Workflow sem capability explícita** assume `currentStatus: 'SPECIFICATION'` (nunca
 `IMPLEMENTED` por omissão) — consistente com `isaWorkflowCapability.js`.

## 4. Evidência de teste

 — 11 testes (3 blocos:
`gerarCatalogoAgentes`, `gerarCatalogoWorkflows`, `gerarCatalogoCapabilities`), cobrindo os 5
invariantes acima mais o caso de registro vazio. Executado via harness isolado (Node 24, vitest
2.1.9): **11/11 passando**. Regressão completa após a inclusão do módulo:
`agent-runtime` 112 arquivos / 1208 passando + 1 skip (1209) — de 111/1197+1 antes da missão, sem
nenhuma regressão; `agent-os-core` 120/120 inalterado.

## 5. Uso pretendido (fora do escopo desta missão)

Uma futura tela de administração ou endpoint de observabilidade pode chamar
`gerarCatalogoCapabilities` para exibir "o que a ISA sabe fazer hoje" sem tocar em nenhum
registro de decisão. Nenhuma rota HTTP/CLI foi criada nesta missão — o módulo existe apenas na
camada de biblioteca (`apps/agent-runtime/src/isa/`), consistente com a autorização da seção 33
("introspectores read-only" estão na lista do que pode ser implementado diretamente).

## 6. Rastreabilidade

- Autorização: Missão 038, enunciado seção 6 (IMPLEMENT explícito) e seção 33 (lista de permitidos).
- Base: `ISA-ENTERPRISE-CAPABILITY-MODEL.md` (schema), `toolRegistry.js`/`agentRegistry.js`/
 `isaWorkflowRegistry.js` (fontes de dados reais, Missões 005/007/011).
- Decisão: `DECISIONS.md` §95 (D-277).
