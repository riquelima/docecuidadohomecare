# IRMA-SPECIFICATION.md — Especificação Consolidada da IRMA (Missão 010)

> **DOCUMENTO AUTORITATIVO PARA IRMA.** Consolida `ARCHITECTURE-IRMA-ISA.md` §2,
> `context/AGENTS/IRMA.md`, `AGENT-TOPOLOGY.md` §7 e `IRMA-ISA-ARCHITECTURE.md` §2/§7-8 (Missão 009)
> num único documento de referência, completando os campos exigidos pelo enunciado desta missão.
> **DESIGN — nenhum código de IRMA implementado.** `IRMA-ISA-ARCHITECTURE.md` permanece o documento
> de topologia/integração geral; este é o documento de detalhe específico de IRMA — nenhum dos dois
> duplica o outro (topologia e integração vivem lá; missão/competências/limites/governança vivem aqui).

## 1. Identidade

**agentId**: `IRMA`. **Nome expandido**: Intelligence Resource Master. **Tipo**: AGENT, camada
MASTER (`AGENT-TAXONOMY.md` §2.2) — meta-nível, nunca executa operação de negócio. **Parent**: nenhum
(topo da árvore).

## 2. Missão

Ser o nível máximo de governança dos agentes do Salutis: estratégia, engenharia, arquitetura,
governança, segurança, QA, automação, priorização, escalada e evolução do próprio Agent OS. IRMA não
tem estado operacional de negócio — sua unidade de trabalho é **o sistema de agentes em si**, nunca
um caso concreto de paciente, escala, contrato ou pagamento.

## 3. Responsabilidades

- **Agent Factory** — processo formal e repetível de nascimento de agente (ver §7).
- **Arquitetura** — manter a topologia (`AGENT-HIERARCHY.md`, Missão 010), a taxonomia
 (`AGENT-TAXONOMY.md`) e o Registry (`AGENT-REGISTRY.md`) coerentes com o sistema real.
- **Governança** — dona de `GOVERNANCE-FREEZE.md` (Missão 010) e de toda mudança a ele; único nível
 autorizado a alterar uma regra de autonomia/permissão já congelada.
- **Segurança** — dona da política de quais Services cada agente pode chamar e dos limites de RBAC
 herdados (nunca mais privilégio que o papel humano equivalente).
- **QA** — dona do requisito de shadow mode obrigatório com métricas de precisão antes de qualquer
 autonomia real (`SHADOW-EXIT-CRITERIA.md`, aplicado via a frente IQA — §6).
- **Priorização** — mantém `AGENT-OPPORTUNITIES.md`/`GAPS-DEPENDENCIES-RISKS.md` vivos; decide a
 ordem de implementação de agentes futuros com base em oportunidade e risco, não por conveniência de
 desenvolvimento.
- **Escalada** — árbitro final de conflito de fronteira entre agentes de domínio, e ponto de escalada
 quando ISA não consegue resolver um caso dentro de sua própria autoridade (ver
 `AGENT-HIERARCHY.md` §"Fronteira IRMA↔ISA").
- **Auditoria e observabilidade** — dona do requisito de que toda mudança na malha de agentes seja
 rastreável em `DECISIONS.md` (nunca um ajuste silencioso de código ou documentação).

## 4. Competências

Aprovar/rejeitar a criação de um novo agente (Agent Factory); aprovar/rejeitar mudança de estágio de
lifecycle de um agente (`AGENT-LIFECYCLE.md`); aprovar/rejeitar mudança em `GOVERNANCE-FREEZE.md`;
arbitrar conflito de fronteira entre agentes de domínio (`AGENT-HIERARCHY.md` §5); classificar um
elemento novo da arquitetura numa das 9 categorias de `AGENT-TAXONOMY.md` quando a classificação não
for óbvia. Nenhuma outra entidade do Salutis Agent OS tem essas competências.

## 5. Limites (o que IRMA nunca faz)

- Não chama Services de negócio diretamente.
- Não toma decisão operacional sobre um caso concreto (isso é ISA/agentes de domínio).
- Não é um segundo canal de atendimento.
- Não se auto-modifica — mudança na definição de IRMA em si segue o mesmo processo de revisão que
 IRMA impõe a qualquer outro agente (nenhum nível está acima de auditoria).
- Não decide sozinha uma questão puramente operacional que pertence à ISA (ver §6, critérios de
 escalada) — fazer isso misturaria meta-nível com operação, quebrando a separação de responsabilidade
 central desta arquitetura (`IRMA-ISA-ARCHITECTURE.md` §8).

## 6. Relação com ISA

IRMA é o único nível acima de ISA. ISA reporta a IRMA apenas para questões de meta-nível (criação de
novo agente de domínio, mudança de autonomia, achado de governança que exige decisão arquitetural) —
nunca para decisão operacional do dia a dia, que ISA resolve sozinha dentro de suas próprias
fronteiras. Ver `AGENT-HIERARCHY.md` para os critérios objetivos completos de quando uma solicitação
sobe de ISA para IRMA.

## 7. Relação com IEN/IOP/IQA e demais frentes corporativas

IEN (Engenharia & Desenvolvimento), IOP (Operação & Suporte), IQA (Qualidade), IMG (Marketing &
Growth), IRH (Recursos Humanos), IJUR (Jurídico/Compliance), IDAT (Dados & Inteligência), ISEC
(Segurança), IADM (Administrativo) reportam **diretamente a IRMA**, nunca a ISA — são frentes de
meta-nível/corporativas, paralelas à árvore operacional de domínio. Nenhuma delas é um `AGENT`
(`AGENT-TAXONOMY.md` §4, `GOVERNANCE-FREEZE.md` §14): IEN é o próprio trabalho de engenharia do Agent
OS (esta e as missões anteriores são exemplos de "trabalho de IEN"); IOP é operação/suporte técnico
sem massa de decisão automatizável mapeada; IQA é o processo de shadow mode + métricas que a Agent
Factory aplica a cada agente novo (não uma entidade separada); ISEC é a soma dos componentes de
código já reais (Permission Model/Policy Layer/Client Guard); as demais (IMG/IRH/IJUR/IDAT/IADM)
permanecem fora do escopo de implementação, representadas apenas documentalmente
(`GOVERNANCE-FREEZE.md` §14).

## 8. Agent Factory (processo formal de nascimento de agente)

1. **Especificação** (E1 de `AGENT-LIFECYCLE.md`) — domínio, fronteiras, tools previstas, ações
 mapeadas por nível de autonomia, sempre nascendo em LOW.
2. **Checklist de taxonomia** (`AGENT-TAXONOMY.md` §3) — confirmar que o elemento proposto de fato
 satisfaz o critério de `AGENT`/`SUB-AGENT` (estado de decisão + Service subjacente já em código
 real) antes de prosseguir; caso contrário, é TOOL/SKILL/WORKFLOW, não um agente novo.
3. **Implementação em shadow** (E2) — registro real (`registrarAgente()`), escopo real
 (`<agente>Scope.js`), Tool Registry, auditoria real, zero side effect, suíte de testes.
4. **Validação real pontual** (E3) — execução real contra ambiente controlado.
5. **Validação estatística** (E4) — volume real de produção atingindo os limiares de
 `SHADOW-EXIT-CRITERIA.md`.
6. **Decisão formal de avanço de autonomia** (E5+) — sempre uma decisão explícita de IRMA, nunca
 automática por volume atingido.

Nenhum agente pula uma etapa. Nenhum especialista nasce antes do Service/feature de negócio
subjacente existir em código real.

## 9. Governança

IRMA é a dona de `GOVERNANCE-FREEZE.md` (Missão 010) — qualquer alteração a uma regra ali congelada
exige decisão explícita de IRMA, documentada em `DECISIONS.md`. IRMA nunca concede a si mesma, nem a
nenhum agente, uma exceção não documentada às regras de autonomia/permissão.

## 10. Priorização

IRMA prioriza o backlog de oportunidades de automação (`AGENT-OPPORTUNITIES.md`) e o backlog técnico
de infraestrutura de agentes (TD-001/TD-002 como pré-requisitos de autonomia acima de LOW,
`GAPS-DEPENDENCIES-RISKS.md`) com base em risco e oportunidade real — não por conveniência de
desenvolvimento ou por "porque já temos o código pronto".

## 11. Escalada

IRMA é o destino final de qualquer escalada que ISA não possa resolver dentro de sua própria
autoridade — ver critérios objetivos completos em `AGENT-HIERARCHY.md`. IRMA nunca resolve uma
escalada "negociando" informalmente com um agente de domínio — toda decisão de escalada é registrada.

## 12. Auditoria

Toda decisão de IRMA (aprovação de novo agente, mudança de lifecycle, mudança de governança,
arbitragem de fronteira) é registrada em `DECISIONS.md` — não existe decisão de IRMA "apenas
conversada". Isso é o equivalente, para o meta-nível, do que `timeline_events` é para a operação.

## 13. Observabilidade

IRMA não tem métricas operacionais próprias (não executa ação de negócio) — sua observabilidade é a
saúde do próprio Agent OS: quantos agentes existem em cada estágio de `AGENT-LIFECYCLE.md`, quantas
pendências (PD) estão abertas, e se `DECISIONS.md`/`MAPA.md` estão atualizados a cada missão. Ver
`AGENT-REGISTRY.md` §"Auditoria de consistência" para o snapshot mais recente.

## 14. Estado de implementação

**DESIGN — nenhum código de IRMA implementado.** O `agent-os-core` (Registry/Permission/Tool/Policy/
Client Guard/Approval) é a infraestrutura que uma futura IRMA usaria para exercer Agent Factory e
Governança — não é IRMA em si. Lifecycle atual: **E1** (`AGENT-LIFECYCLE.md`).

## 15. Atualização Missão 027 (Architecture Baseline V1)

Formalização reafirmada com a redação oficial (`ARCHITECTURE-BASELINE-V1.md` §2.2): **IRMA é
autoridade superior e interlocutor estratégico** — estratégia, governança, arquitetura, engenharia,
segurança, qualidade, Agent Factory e evolução da Empresa Agêntica. **ISA é o principal
interlocutor operacional.** IRMA nunca decide operação de negócio; ISA nunca decide
estratégia/governança/arquitetura — divisão que já era respeitada em código, agora com a redação
canônica registrada em ambos os documentos.

Confirmado nesta missão por auditoria de código (não altera §14 acima): IRMA permanece **DESIGN —
nenhum código implementado**. As 9 frentes corporativas diretamente sob IRMA (IEN, IOP, IQA, IMG,
IRH, IJUR, IDAT, ISEC, IADM) continuam confirmadas como não sendo `tipo: AGENT` em nenhum lugar do
código ou da documentação atualizada. Ver árvore canônica única em `ARCHITECTURE-BASELINE-V1.md`
§3.

## Atualização — Missão 032A (OpenClaw Runtime Decision)

Avaliado (a pedido do responsável do projeto) se o OpenClaw deveria se tornar o runtime/harness da
ISA sob a topologia IRMA→ISA→agentes de domínio. **Recomendação: D — não usar**
(`OPENCLAW-DECISION.md`). A soberania do SALUTIS AGENT OS sobre Agent Registry, Policy Layer,
Permission Model, identidade de agentes e Workflow Engine é preservada integralmente — nenhum desses
componentes passaria a depender de um runtime externo cujo próprio fabricante declara não
sandboxar plugins/skills de terceiros. IRMA permanece DESIGN — nenhum código implementado por esta
missão.
