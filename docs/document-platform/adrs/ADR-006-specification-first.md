# ADR-006 — Specification First

> 2026-07-14 · Status: **Aceito** (princípio vinculante do `00_INDEX.md`; disciplina de execução do PO, 2026-07-13).

## Contexto

O legado documental evoluiu por acreção: 30+ migrations documentais, tema por concatenação, validadores nascidos de incidentes (truncamento `max=0`, mig 119), shims de compatibilidade e bypasses de fachada. Cada correção foi feita sem especificação prévia, gerando os riscos 1–7 da DDS-0. Reescrever a plataforma no mesmo estilo reproduziria o resultado.

## Decisão

A SDP segue **Specification First**: nenhuma linha de código antes da especificação completa (DDS-0.6) e do congelamento pós-review adversarial (DDS-0.7). Sequência inviolável: DDS-0 (auditoria por evidência) → DDS-0.5 (Stability Contract) → DDS-0.6 (especificação, docs 03–12 + ADRs + diagramas) → DDS-0.7 (Architecture Review) → **CONGELAMENTO** → DDS-1+ (implementação por fases homologadas). Cada fase tem gate de aprovação do PO. A implementação passa a ser engenharia contra especificação, não projeto exploratório.

## Consequências

- Implementação da DDS-1 tem critérios objetivos de pronto (conformidade com docs 03–12 + CT-01..13 — numeração atualizada na DDS-0.7A).
- Mudança de rumo pós-congelamento tem custo explícito (versionamento, ADR-010) — freio deliberado contra acreção.
- Custo assumido: latência até a primeira entrega de código; mitigado pelo escopo faseado (Ata v1.0 primeiro).
- Divergência descoberta na implementação volta como proposta de revisão de especificação — nunca "ajuste silencioso".

## Alternativas rejeitadas

1. **Desenvolvimento iterativo direto (código como especificação)** — foi o modelo do legado; a DDS-0 documenta o resultado.
2. **Especificação parcial (só interfaces públicas)** — deixaria print, tokens e marca (as maiores fontes de incidente) sem contrato.
3. **Prototipar durante a especificação** — protótipo vira produção sob pressão; proibição explícita de código na DDS-0.6 elimina a tentação.
