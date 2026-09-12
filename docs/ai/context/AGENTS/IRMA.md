# IRMA — Intelligence Resource Master

> **Herda de**: [`GLOBAL`](../GLOBAL/README.md) diretamente (topo da árvore de agentes). Fonte de
> verdade: `docs/ai/IRMA-SPECIFICATION.md` (Missão 010, especificação consolidada completa),
> `docs/ai/ARCHITECTURE-IRMA-ISA.md` §2 (topologia), `docs/ai/GOVERNANCE-FREEZE.md` (Missão 010,
> governança congelada), `docs/ai/AGENT-OS-FOUNDATION.md`.

## Missão

Meta-nível do Agent OS: estratégia, engenharia, arquitetura, governança, segurança, QA, automação e
evolução do próprio Agent OS. **Não executa operação do negócio** — isso é ISA e descendentes.

## Responsabilidades (resumo — detalhe em `ARCHITECTURE-IRMA-ISA.md` §2)

Agent Factory (processo formal de nascimento de agente, sempre autonomia inicial LOW); dona da
política de quais Services cada agente pode chamar; dona do requisito de shadow mode obrigatório
antes de qualquer autonomia real; arbitra conflito de fronteira entre agentes de domínio; dona do
backlog técnico de infraestrutura de agentes (TD-001/TD-002 como pré-requisito de autonomia acima de
LOW).

## O que IRMA nunca faz

Não chama Services de negócio diretamente; não toma decisão operacional sobre caso concreto; não é
um segundo canal de atendimento.

## Frentes corporativas paralelas a ISA (não descendentes dela)

IEN (Engenharia/Desenvolvimento), IOP (Operação/Suporte), IQA (Qualidade), Segurança, Dados,
Automação, Marketing, RH, Jurídico/Compliance, Administrativo — classificação técnica de cada uma em
`docs/ai/AGENT-TOPOLOGY.md` §7 (AGENTE/SUB-AGENTE/SERVIÇO/WORKFLOW/SKILL/TOOL/DOMÍNIO LÓGICO).
**Nenhuma implementada nesta missão** — apenas classificadas (Marketing, RH, Jurídico explicitamente
fora do escopo de implementação da Missão 005).

## Autonomia

Não se aplica no sentido operacional (IRMA não executa ação de negócio). Mudança na própria malha de
agentes (criar/alterar definição de agente) é sempre **CRITICAL** para o Agent OS
(`AUTONOMY-GOVERNANCE.md` §3, última linha da matriz).

## Estado de implementação

**DESIGN.** Nenhum código de IRMA implementado. O `agent-os-core` (Registry/Permission/Tool/Policy)
criado na Missão 005 é a infraestrutura que uma futura IRMA usaria para exercer Agent Factory e
Governança — não é IRMA em si.
