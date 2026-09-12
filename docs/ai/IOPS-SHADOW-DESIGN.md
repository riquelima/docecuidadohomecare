# Desenho Técnico do Piloto IOPS (Modo Shadow)

> Desenho do IOPS em modo shadow. Base: `RUNTIME-DECISION.md`, `AGENT-OS-ARCHITECTURE.md`,
> `AUTONOMY-MATRIX.md`. O shadow **nunca** escreve em collection operacional — este é o invariante
> central de todo o desenho abaixo. Para o que está construído, ver
> `docs/ai/IOPS-IMPLEMENTATION.md`.

## 1. Fluxo Completo

```
atendimentos (mutação relevante: status indicando gap/necessidade de cobertura)
 │
 ▼ [pb_hook NOVO — "agent-watcher-cobertura", leve, síncrono, mesmo padrão dos 6 hooks alerta-*]
agent_fila_analise (INSERT: atendimento_id, tipo, detectado_em)
 │
 ▼ [Agent Runtime assina via Realtime — mesmo mecanismo de CoberturaView.jsx]
IOPS (dentro do Agent Runtime)
 │ chama, só leitura, via Tool Registry:
 │ coverageService.buscarCobertura(...) → ce.calcularRanking / ce.explicar internamente
 ▼
Recomendação (melhor candidato + ranking completo + explicação + nível de score)
 │
 ▼ [grava, nunca em atendimentos]
agent_decisoes_cobertura (INSERT: payload completo) + timeline_events (INSERT: resumo)
 │
 ▼
Revisão humana (assíncrona, em lote — NÃO é aprovação por item; é auditoria periódica da qualidade)
```

## 2. Dados de Entrada

**Gatilho** (INFERIDO — o nome exato do campo de status de `atendimentos` que indica "gap" não está
mapeado linha a linha; ver §9 para o que a implementação de fato fez com essa incerteza): mutação
(create/update) em `atendimentos` cujo estado resultante indique necessidade de cobertura — mesmo
evento que dispara a lógica manual hoje (`CoberturaView.jsx`).

**Dados lidos pelo agente** (via Tool Registry, só leitura, mesmos dados que o fluxo humano já usa
hoje):
- `atendimentos` (o registro que originou o gap: paciente, data, turno).
- `cuidadoras` (candidatas ativas).
- `profissional_clientes` (vínculo profissional × paciente, usado no matcher).
- `pacientes` (estado operacional — bloqueios via `operationalStateEngine`).
- `financeiroAdapter` (custo, dimensão de 10% do ranking — mesmo dado que o humano já vê hoje).

## 3. Dados de Saída (`agent_decisoes_cobertura`, collection nova)

Campos propostos (schema de migration, a ser criado só na fase de implementação):

- `atendimento_id` (referência) — nunca dado clínico embutido, só a referência (princípio de
 minimização, ver `AGENT-SECURITY-GOVERNANCE.md` §4).
- `candidatos_ranking` (JSON — saída bruta de `ce.calcularRanking`).
- `melhor_candidato_id`, `melhor_candidato_score`, `melhor_candidato_nivel`
 (excelente/bom/adequado/baixo/inadequado).
- `explicacao` (saída de `ce.explicar`, texto/estrutura já pronta no engine).
- `status` — fixo em `'sugerido_shadow'` nesta fase (nunca `'confirmado'`/`'aplicado'`).
- `actor_id` — `'agente:iops'` (nunca um usuário humano, nunca o superusuário).
- `correlation_id` — gerado pelo Policy Layer no momento da decisão.
- `criado_em`.

## 4. Eventos

- **Consumido**: mutação de `atendimentos` (via `agent_fila_analise`, não diretamente — desacopla o
 agente do schema exato de `atendimentos` ao longo do tempo).
- **Publicado**: nenhum evento de domínio novo nesta fase (deliberado — shadow não deve influenciar
 nenhum outro consumidor do sistema). Apenas o registro em `timeline_events` (que já é, por
 natureza, terminal/consultivo, não um gatilho para outros processos).

## 5. Permissões (conta técnica interina — ver `AGENT-SECURITY-GOVERNANCE.md` §2 para o desenho completo)

Escopo mínimo, API Rules explícitas por collection:

| Collection | Permissão da conta técnica IOPS-shadow |
|---|---|
| `atendimentos`, `pacientes`, `cuidadoras`, `profissional_clientes` | Leitura apenas |
| `agent_fila_analise` | Leitura (consumo) + delete/marcação de processado |
| `agent_decisoes_cobertura` | Inserção apenas (nunca update/delete — write-once, mesmo princípio de `timeline_events`) |
| `timeline_events` | Inserção apenas |
| Qualquer outra collection (`financeiro*`, `contratos*`, `leads*`, etc.) | Nenhum acesso |

## 6. Logs e Métricas de Sucesso

**Logs**: cada decisão é, por si, um log estruturado (a própria linha em `agent_decisoes_cobertura`).
Nenhum log adicional fora do banco é necessário para o MVP do piloto.

**Métricas de sucesso** (consultáveis diretamente nas collections novas, sem infraestrutura de
observabilidade nova):

1. **Cobertura de detecção** — proporção de gaps reais (identificados manualmente por um coordenador
 no mesmo período) que o agente também detectou. Mede se o gatilho (`pb_hook`) está correto.
2. **Taxa de concordância** — quando um humano resolve o mesmo gap de forma independente (sem ver a
 sugestão do agente, por desenho do shadow), compara-se o profissional escolhido pelo humano com o
 `melhor_candidato_id` do agente. Esta é a métrica central de decisão para avançar à Fase 2.
3. **Distribuição de score** — quantas sugestões caem em cada faixa (excelente/bom/adequado/baixo/
 inadequado). Informa o limiar de autonomia futuro, ainda não definido.
4. **Latência de detecção** — tempo entre a mutação em `atendimentos` e o registro em
 `agent_decisoes_cobertura`. Mede a responsividade do hook + worker.
5. **Zero efeito colateral** — auditoria periódica confirmando que a conta técnica `agente:iops`
 nunca aparece em `timeline_events` fora de inserções nas 2 collections permitidas.

## 7. Critérios de Saída da Fase Shadow (definidos aqui como recomendação técnica; o valor exato de cada limiar é do PO)

- Volume mínimo de decisões coletadas (recomenda-se um período de calendário, não um número fixo
 absoluto, para capturar variação real de demanda — ex.: 4 a 6 semanas de operação).
- Taxa de concordância mínima aceitável definida pelo PO antes do início da coleta (evita ajustar o
 critério depois de ver o resultado).
- Nenhuma violação de escopo de permissão registrada durante todo o período.
- Confirmação de que os pré-requisitos de governança e RBAC estão endereçados antes de avançar — não
 durante a Fase 1, mas como condição de saída dela.

## 8. O Que Este Piloto Explicitamente NÃO Faz

- Não escreve em `atendimentos`, `escalas_padrao`, ou qualquer collection operacional.
- Não notifica nenhum humano (isso é Fase 2).
- Não usa LLM (achado de `RUNTIME-DECISION.md` §3 — a decisão é determinística, herdada do
 `coverageEngine`).
- Não decide nada sobre Financeiro, Contratos, ou qualquer domínio fora de Cobertura.
- Não é avaliado por "acerto/erro" absoluto nesta fase — é avaliado por **concordância com o
 comportamento humano real**, que é a métrica correta para calibrar confiança antes de qualquer
 autonomia.

## 9. Onde a implementação diverge deste desenho

Detalhe completo em `docs/ai/IOPS-IMPLEMENTATION.md`. Principais pontos de contato:

- **§2 (Gatilho)** — a incerteza registrada aqui ("nome exato do campo de status que indica gap") é
 **irrelevante por desenho**: o hook não filtra por nenhum campo de `atendimentos` — ele enfileira
 **toda** mutação (create/update), e é o worker Node (`escalaEngine.precisaCobertura` + checagem de
 `cuidadora_diurno_id`/`cuidadora_noturno_id` vazio) quem decide se há lacuna real.
- **§3 (Dados de Saída)** — schema construído como proposto (`atendimento_id`,
 `candidatos_ranking`, `melhor_candidato_id/score/nivel`, `explicacao`, `status`, `actor_id`,
 `correlation_id`, `created`), mais dois campos: `turno` e `data_referencia`, necessários para a
 checagem de idempotência abaixo.
- **§1/§5 (Fluxo/Permissões)** — como desenhado, com uma mudança no mecanismo de consumo:
 **polling** (não assinatura Realtime) — ver `IOPS-IMPLEMENTATION.md` §8 para a justificativa
 completa (risco/complexidade da primeira entrega; trocável sem tocar em `iopsAgent.js`).
- **Reforço além do desenho**: antes de gravar uma decisão, o worker verifica se já existe uma
 decisão para o mesmo atendimento+turno+data e, se sim, não duplica nem re-executa o
 `coverageEngine` — segunda camada de defesa do GATE 1 (a primeira é o índice único de `event_id`
 da fila).
- **§6 (Métricas)** — um endpoint HTTP (`GET /metrics`) sobre contadores em memória, em vez de
 "consulta direta às collections" pura — mesma filosofia (nenhuma stack de observabilidade
 dedicada), só um formato mais conveniente para automação futura de dashboard.
- **§8 (O que o piloto não faz)** — as garantias listadas são impostas pela estrutura do código
 (GATE 4, `IOPS-IMPLEMENTATION.md` §6), não apenas pelo desenho.
