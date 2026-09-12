# SALUTIS — Contexto Técnico do Sistema Real

> Herda de [`GLOBAL`](../GLOBAL/README.md). Fonte de verdade primária:
> (discovery técnico completo, Missão 002) — este arquivo é um resumo de navegação, não uma cópia.

## Arquitetura (referência rápida)

```
Page/Hook (React) → Service (IO) → Engine (puro) → PocketBase
```

Regra fechada desde 2026-07-04 (`TASK-ARCH-002`): UI nunca importa Engine diretamente. Ver
`DISCOVERY-SALUTIS.md` §2.

## Onde encontrar cada fato técnico (ponteiros, não duplicação)

| Fato | Onde está a fonte de verdade |
|---|---|
| Mapa completo de Engines (12+ motores) | `DISCOVERY-SALUTIS.md` §3 |
| Collections e Services | `DISCOVERY-SALUTIS.md` §4 |
| RBAC (8 papéis humanos) | `apps/web/src/lib/roles.js` + `permissions.js` (código real); resumo em `DISCOVERY-SALUTIS.md` §5 |
| Eventos e Realtime Foundation | `docs/ai/EVENT-AND-WORKFLOW-MAP.md` |
| Workflows (22 catalogados) | `docs/ai/EVENT-AND-WORKFLOW-MAP.md` §2 |
| Segurança — estado real vs. documentado | `DISCOVERY-SALUTIS.md` §8 |
| Módulos de negócio classificados (EXISTENTE/PARCIAL/AUSENTE) | `DISCOVERY-SALUTIS.md` §10 |
| Arquitetura TO-BE (BPS-005 etc.) vs. código real | `DISCOVERY-SALUTIS.md` §11 |
| Dívida técnica com impacto direto em agentes (TD-001, TD-002, cache financeiro) | |

## Fatos que todo agente de domínio deve herdar sem exceção

- **Nenhum agente chama Engine diretamente** — sempre via Service (mesma regra da UI humana,
 `ARCHITECTURE-IRMA-ISA.md` §4).
- **Nenhum agente contorna os `pb_hooks bloqueio-*`** escrevendo via `pb.collection` direto —
 proibido mesmo com bug/má orientação (`EVENT-AND-WORKFLOW-MAP.md` §4).
- **`DomainEventBus` não é utilizável por um agente backend** (é local a uma aba de navegador) — um
 agente contínuo depende de `pb_hooks` + Realtime Foundation ou de um processo dedicado
 (`DISCOVERY-SALUTIS.md` §6.4).
- **TD-001/TD-002 (WorkflowEngine sem idempotência nativa / histórico só em memória) bloqueiam
 autonomia acima de LOW** para qualquer agente que dispare workflows — `GOVERNANCE/README.md`.
