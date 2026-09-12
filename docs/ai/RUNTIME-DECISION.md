# RUNTIME-DECISION.md — Decisão de Infraestrutura de Execução de Agentes

> Missão 003. Fecha a pendência PD-01 da Missão 002 (`DECISIONS.md`). Base factual:
> `ARCHITECTURE-IRMA-ISA.md` §4, `GAPS-DEPENDENCIES-RISKS.md` G-01/G-02, e leitura confirmada de
> `pricingService.js`/`coverageService.js` (módulos JS puros, sem dependência de React, já
> reutilizáveis fora do navegador). Convenção CONFIRMADO/INFERIDO/PENDENTE mantida.

## 1. As 3 Opções (recapituladas da Missão 002)

- **Opção A — Serviço backend dedicado** (Node, processo próprio ou função serverless) que importa
 diretamente os Services/Engines já existentes.
- **Opção B — `pb_hooks` (JSVM do PocketBase)** como único ponto de execução de lógica de agente.
- **Opção C — Híbrido**: `pb_hooks` para detecção/gatilho de baixo risco, serviço backend dedicado
 para orquestração de agente (decisão, ferramentas, e — quando necessário — LLM).

## 2. Comparação Objetiva

| Critério | A — Backend dedicado | B — `pb_hooks` (JSVM) | C — Híbrido |
|---|---|---|---|
| **Arquitetura** | Processo Node próprio, importa Services reais (`coverageService.js` etc.) sem reescrita | Tudo roda dentro do runtime JSVM (goja) do PocketBase — mesmo processo do banco | Dois componentes com responsabilidade separada: hook (evento) + worker (decisão) |
| **Execução fora do navegador** | Sim, nativamente — é o objetivo do componente | Sim — já é server-side hoje (18 hooks reais, CONFIRMADO) | Sim, nos dois pontos |
| **Integração com Salutis Core** | Direta e sem atrito — Services já são módulos JS puros de IO (CONFIRMADO por leitura), zero código de domínio duplicado | Exigiria **reimplementar** a lógica de `coverageEngine`/Services em JS compatível com goja (módulos ES modernos, imports de arquivo, ~2.400 linhas só do CoverageEngine) — violaria diretamente o princípio "evitar código duplicado" das instruções do projeto | Detecção (hook) não duplica lógica de negócio (só observa mutação); decisão (worker) reusa Services como na Opção A |
| **Event Bus** | Pode assinar Realtime Foundation como um cliente PocketBase comum (mesma API `pb.collection(x).subscribe()` já usada pelo frontend, CONFIRMADO como padrão) | É a própria origem dos eventos de banco — não precisa "assinar" nada, mas não alcança o `DomainEventBus` (que é só de browser, isso não muda em nenhuma opção) | Hook publica no banco (fila), worker assina Realtime sobre essa fila — reaproveita 2x o mesmo mecanismo real já validado pelo Night Shift |
| **Persistência de estado** | Livre — pode manter estado em memória do processo ou em collections novas | Sem estado de longa duração confiável entre execuções de hook (cada hook é stateless por request/evento) | Estado vive nas collections novas (fila + decisões), nunca no processo — mais robusto a restart |
| **RBAC** | Usa conta técnica dedicada (papel próprio, ver `AGENT-SECURITY-GOVERNANCE.md`) — mesmo padrão de "app cliente autenticado" que o frontend já usa | Roda com privilégio de sistema do PocketBase (contexto de hook tem acesso amplo por padrão) — **maior risco de excesso de privilégio se mal configurado** | Hook mantém privilégio mínimo (só grava na fila); worker usa conta técnica escopada — melhor separação |
| **Segurança** | Superfície de ataque adicional (novo processo, novas credenciais) mas isolável/monitorável independentemente | Qualquer bug em um hook de agente roda **dentro do processo do banco de produção** — um loop infinito ou exceção mal tratada pode afetar a disponibilidade do PocketBase inteiro (risco já mitigado hoje pelos 18 hooks existentes por serem simples e síncronos; um agente com lógica condicional complexa é um perfil de risco diferente) | Reduz a superfície de risco do JSVM: o hook fica deliberadamente simples (mesmo padrão dos 18 hooks `bloqueio-*`/`alerta-*` já existentes), a complexidade migra para um processo isolável |
| **Observabilidade** | Logs/métricas de processo próprio (stdout, APM se adicionado) — controle total | Logs de hook do PocketBase (já usados pelos 18 hooks reais) — mais limitado, sem stack de métricas própria | Cada componente logga no seu próprio nível — hook usa o log do PocketBase (já existente), worker usa log de aplicação (novo, mas simples) |
| **Escalabilidade** | Escala como qualquer processo Node (múltiplas instâncias, fila de trabalho) — path claro para múltiplos agentes de domínio no futuro | Escala junto com o PocketBase — pode competir por recursos com o banco em produção sob carga de agente pesada | Separa as duas escalas: hook é leve e escala com o banco (aceitável, mesmo perfil dos hooks já existentes); worker escala independentemente |
| **Custo/Complexidade** | Custo de operar um processo a mais (deploy, monitoramento, restart) — mas reaproveita 100% do código de Service existente | Custo de infraestrutura zero adicional — mas custo de **retrabalho de lógica** alto e risco de divergência entre a lógica "de agente" (JSVM) e a lógica "humana" (browser) do mesmo domínio ao longo do tempo | Custo intermediário: só 1 processo novo (o worker); o hook é incremental sobre um padrão já existente (18 hooks) |
| **Impacto em IRMA→ISA→agentes** | Um único runtime hospeda IRMA (governança/registro), ISA (orquestração) e todos os agentes de domínio — caminho natural para crescer a topologia inteira (`AGENT-TOPOLOGY.md`) num só lugar | Cada "agente" viraria um ou mais hooks dispersos — a topologia hierárquica (IRMA→ISA→domínio) fica difícil de expressar dentro do modelo de hooks independentes do PocketBase | O worker é onde IRMA/ISA/agentes realmente vivem; os hooks continuam sendo apenas "sensores" de baixo nível — a hierarquia fica inteira no lugar certo |
| **Aderência ao IOPS shadow** | Suficiente sozinha, mas reintroduz o problema de **quem dispara o worker** sem um evento de banco (poll manual ou cron do próprio processo, menos preciso que um gatilho real de mutação) | Sozinha, esbarra na limitação de não conseguir rodar `ce.calcularRanking`/`ce.explicar` sem reescrever o CoverageEngine em JSVM | **Encaixe exato**: hook detecta mutação relevante em `atendimentos` (recomendação já registrada em `EVENT-AND-WORKFLOW-MAP.md` §5) → worker (Opção A) consome e chama o `coverageEngine`/`coverageService` real sem reescrita |

## 3. Achado Central Desta Análise

**IOPS, no modo shadow, não precisa de LLM.** `ce.buscarCobertura`/`ce.calcularRanking`/`ce.explicar`
já são funções determinísticas, puras e testadas (`PILOT-ESCALAS.md` §4) — o "agente" aqui é uma
camada de **orquestração e governança** sobre um motor de decisão que já existe, não um raciocínio
generativo. Isso muda o cálculo de custo/complexidade a favor da Opção C: o worker inicial não
precisa hospedar um cliente de LLM, apenas invocar Services já existentes — o LLM só entra quando
IRMA/ISA/ICRM(IWA) precisarem de interpretação de linguagem natural (mensagem de WhatsApp), o que é
uma fase posterior e um agente diferente.

## 4. Recomendação Arquitetural

**Opção C — Híbrido.** Justificativa objetiva, em ordem de peso:

1. **É a única opção que não duplica lógica de negócio** (critério "evitar código duplicado",
 instruções gerais do projeto) — a Opção B exigiria reescrever o CoverageEngine em JSVM; a Opção A
 pura ainda precisa de um gatilho confiável, que o hook já resolve com uma peça pequena e no padrão
 já existente.
2. **Reaproveita 2 padrões já validados em produção**: os `pb_hooks` (18 exemplos reais) para a parte
 de detecção, e o padrão de assinatura Realtime (`pb.collection(x).subscribe()`, validado pelo
 próprio Night Shift em 5 domínios) para a parte de consumo — o worker apenas se torna um novo
 *tipo* de assinante (processo Node em vez de componente React), não um mecanismo novo.
3. **Isola o risco**: um hook de detecção é simples e failure-safe (mesmo perfil dos 6 hooks
 `alerta-*` já existentes); a complexidade de decisão/orquestração/futuro-LLM fica num processo
 isolado, que pode falhar, reiniciar ou ser pausado sem afetar o PocketBase em produção.
4. **É o único caminho que hospeda a hierarquia IRMA→ISA→agentes de domínio num lugar coerente** —
 pré-requisito direto para a Agent Factory (`ARCHITECTURE-IRMA-ISA.md` §2) crescer no futuro sem
 reformular o runtime a cada novo agente.

**O que esta decisão NÃO resolve ainda** (fica para `IMPLEMENTATION-ROADMAP.md`): tecnologia exata do
worker (Node puro vs. framework), local de hospedagem (mesmo host do PocketBase vs. serviço
separado), e se o worker roda como processo único ou multi-instância — são decisões de implementação,
não de arquitetura, e ficam para a execução real (fora do escopo desta missão, que termina em DESIGN
COMPLETE).

## 5. Missão 004 — Validação Empírica da Decisão

A Opção C foi implementada e testada (`docs/ai/IOPS-IMPLEMENTATION.md`), confirmando os 4 pontos da
recomendação em §4: nenhuma linha de `coverageEngine`/`escalaEngine` foi reescrita (reutilizados via
um loader ESM que resolve os aliases `@/...` do Vite dentro de um processo Node puro — `apps/agent-
runtime/src/aliasLoader.mjs`); o `pb_hook` novo permaneceu deliberadamente simples (só enfileira,
nunca decide); o worker roda isolado do processo do PocketBase; e a hierarquia IRMA→ISA→agentes
continua tendo um único lugar coerente para crescer (`apps/agent-runtime`), mesmo que ainda hospede
só 1 agente.

Tecnologia escolhida para as lacunas deixadas em aberto acima: **Node puro** (sem framework de
agentes), processo **único**, hospedado como um novo workspace npm (`apps/agent-runtime`) no mesmo
monorepo — decisão de implementação, não de arquitetura, registrada como D-006-bis (ver `DECISIONS.md`
§9). Um desvio real de desenho ocorreu no mecanismo de consumo da fila (polling em vez de assinatura
Realtime) — ver `IOPS-SHADOW-DESIGN.md` §9 e `IOPS-IMPLEMENTATION.md` §10 para a justificativa
completa; não invalida a escolha da Opção C em si, é um detalhe do componente "Event Integration"
dentro dela.
