# SALUTIS — Contexto Técnico do Sistema Real

> Herda de [`GLOBAL`](../GLOBAL/README.md). Fonte de verdade primária: o código real e as bases de
> conhecimento de `docs/pocketbase/anexos/` e `docs/governanca/` — este arquivo é um resumo de
> navegação, não uma cópia.

## Arquitetura (referência rápida)

```
Page/Hook (React) → Service (IO) → Engine (puro) → PocketBase
```

Regra fechada: a UI nunca importa Engine diretamente. Ver `docs/pocketbase/ARCHITECTURE.md`.

## Onde encontrar cada fato técnico (ponteiros, não duplicação)

| Fato | Onde está a fonte de verdade |
|---|---|
| Fronteiras e inventário dos Engines | `docs/governanca/ENGINE_BOUNDARIES.md`; detalhe por motor em `docs/pocketbase/anexos/ENGINES_MASTER.md` |
| Collections | `apps/pocketbase/pb_migrations/` (código real); base de conhecimento em `docs/pocketbase/anexos/COLLECTIONS_MASTER.md` |
| Services | `apps/web/src/services/` (código real); base de conhecimento em `docs/pocketbase/anexos/SERVICES_MASTER.md` |
| RBAC (8 papéis humanos) | `apps/web/src/lib/roles.js` + `permissions.js` (código real); resumo em `docs/seguranca/README.md` |
| Eventos e Realtime Foundation | `docs/ai/EVENT-AND-WORKFLOW-MAP.md` |
| Workflows (22 catalogados) | `docs/ai/EVENT-AND-WORKFLOW-MAP.md` §2 |
| Segurança — autorização, guardas de servidor, credenciais | `docs/seguranca/README.md` |
| Módulos de negócio classificados por estado | `docs/treinamento/00-auditoria/TRAIN-AUD-002_MATRIZ_MESTRA_FUNCIONALIDADES.md` |
| Arquitetura congelada e sua relação com o código real | `docs/governanca/Architecture-Baseline-v1.0.md`; BPS-005 em `docs/escalas/BPS-005_Cobertura_Substituicao.md` |

## Fatos que todo agente de domínio deve herdar sem exceção

- **Nenhum agente chama Engine diretamente** — sempre via Service (mesma regra da UI humana,
 `ARCHITECTURE-IRMA-ISA.md` §4).
- **Nenhum agente contorna os `pb_hooks bloqueio-*`** escrevendo via `pb.collection` direto —
 proibido mesmo com bug/má orientação (`EVENT-AND-WORKFLOW-MAP.md` §4).
- **`DomainEventBus` não é utilizável por um agente backend** (é local a uma aba de navegador) — um
 agente contínuo depende de `pb_hooks` + Realtime Foundation ou de um processo dedicado.
- **TD-001/TD-002 (WorkflowEngine sem idempotência nativa / histórico só em memória) bloqueiam
 autonomia acima de LOW** para qualquer agente que dispare workflows — `GOVERNANCE/README.md`.
