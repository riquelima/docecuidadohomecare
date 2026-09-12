# context/ — Fundação de Contexto Institucional e Técnico (Missão 005)

> Estrutura versionada de contexto para os agentes do Salutis Agent OS. Ver `docs/ai/CONTEXT-FOUNDATION.md`
> para a especificação completa (regras, convenção de herança, formato). Este README é só o mapa de
> navegação.

## Princípio central

**Cada informação tem exatamente uma fonte de verdade.** Os arquivos aqui dentro raramente contêm o
fato em si — na maioria das vezes contêm um **ponteiro** para onde o fato já está documentado
(código real, migration, ou um dos documentos de `docs/ai/*.md` já produzidos nas Missões 002-004A) e,
quando necessário, uma **consolidação curta** (não uma cópia) desse fato no nível certo da hierarquia.
Isso evita a pior forma de dívida documental: duas versões do mesmo fato divergindo silenciosamente ao
longo do tempo.

## As 6 pastas

| Pasta | Conteúdo | Fonte de verdade primária |
|---|---|---|
| [`GLOBAL/`](GLOBAL/README.md) | Contexto institucional que vale para QUALQUER agente, de qualquer camada — quem é a Salutis, o que ela faz, princípios de trabalho | Instruções gerais do projeto (Cowork) + |
| [`SALUTIS/`](SALUTIS/README.md) | Contexto técnico do sistema real — arquitetura, engines, collections, RBAC, eventos | |
| [`DOMAINS/`](DOMAINS/README.md) | Um arquivo por domínio de negócio (CRM, Pacientes, Contratos, Documentos, Escalas, Cobertura, Financeiro) | `docs/ai/AGENT-TOPOLOGY.md` + `DISCOVERY-SALUTIS.md` §3-4 |
| [`AGENTS/`](AGENTS/README.md) | Um arquivo por agente (IRMA, ISA, e cada agente de domínio/especialista) — a cadeia de herança vive aqui | `docs/ai/ISA-SPECIFICATION.md`, `DOMAIN-AGENTS-SPECIFICATION.md`, `ARCHITECTURE-IRMA-ISA.md` |
| [`GOVERNANCE/`](GOVERNANCE/README.md) | Autonomia, permissões, segurança, LGPD, auditoria — as regras que todo agente herda | `docs/ai/AGENT-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`, `AGENT-SECURITY-GOVERNANCE.md` |
| [`HISTORY/`](HISTORY/README.md) | Linha do tempo das missões do Agent OS (002 → 003 → 004 → 004A → 005 →...) | Este próprio diretório — é a única pasta que É a fonte de verdade, não um ponteiro |

## Mecanismo de herança (IRMA → ISA → domínio → especialista)

Cada arquivo em `AGENTS/<agente>.md` declara, no topo, de quem herda:

```markdown
> **Herda de**: ISA (que herda de IRMA)
```

O corpo do arquivo lista **apenas o que é específico daquele agente** (missão, fronteiras, tools,
autonomia atual) — tudo que não é mencionado é herdado sem alteração do agente-pai. Isso significa que
uma regra de governança definida uma vez em `IRMA.md` (ex.: "nenhum agente nasce acima de LOW") vale
para todos os descendentes sem precisar ser copiada em cada um — mudar a regra em um lugar muda a
cadeia inteira. Ver `docs/ai/CONTEXT-FOUNDATION.md` §3 para o mecanismo completo e seus limites
(é uma convenção documental, não um sistema de resolução automática — um humano ou um futuro IRMA que
leia `IOPS.md` precisa seguir a cadeia manualmente até `ISA.md`/`IRMA.md` para ter o contexto completo).

## Convenção CONFIRMADO/INFERIDO/PENDENTE

Mantida em todos os arquivos desta estrutura, idêntica à usada em desde a Missão 002.
