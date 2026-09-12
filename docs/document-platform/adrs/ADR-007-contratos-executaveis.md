# ADR-007 — Contratos Executáveis

> 2026-07-14 · Status: **Aceito** (homologado na DDS-0.5 — §7 do Stability Contract; emendado na DDS-0.7A — achado AR-09). Testes: CT-01..CT-13.

## Contexto

O legado tinha regras arquiteturais escritas ("nunca importar `@/lib/documentEngine` direto") violadas por 4+ imports dinâmicos não detectados (DDS-0 §4.1). Defesas nasceram como código ad-hoc pós-incidente (`layoutService`/`layoutValidator` após o truncamento) e testes-sentinela que leem código-fonte por regex (risco 7) — frágeis e acoplados a caminhos de arquivo. Regra não executável é violada silenciosamente.

## Decisão

Toda cláusula estrutural do Stability Contract possui proteção declarada no §7 do contrato: teste **automático** (CT-01..CT-09, CT-11..CT-13), teste **híbrido** (CT-10: asserções automáticas de composição + homologação visual) ou verificação **de processo** explicitamente registrada (SC-ARQ-07 e SC-PRT-07 via CT-04 estendido + review; SC-BRD-04 como teste conceitual de aceitação em homologação de implantação). Falha em qualquer contrato automatizado **bloqueia merge** (fail-closed). Cobertura: templates sem CSS (CT-01), valores fora de token (CT-02), sem empresa (CT-03), sem bypass de fachada incl. imports dinâmicos e caminhos próprios de saída (CT-04), componentes independentes (CT-05), trava de versionamento (CT-06), fonte semântica (CT-07), integridade pós-escrita (CT-08), snapshot-antes-de-update (CT-09), contratos de impressão (CT-10), suíte-sentinela (CT-11), engine agnóstico ao renderer (CT-12), fail-closed de marca (CT-13). Os testes-sentinela legados por regex são re-apontados para estes contratos sem perda de invariante. (Emenda DDS-0.7A: o texto original afirmava cobertura automática total com CT-01..11; a redação atual reflete a cobertura real — achado AR-09.)

## Consequências

- Arquitetura deixa de depender de disciplina individual; violação é detectada na esteira, não em produção.
- Anti-padrões da DDS-0 viram casos de teste nominais (lista de padrões do CT-03/CT-04).
- Custo de manutenção da suíte de contratos assumido como parte da plataforma.
- Novo contrato estrutural exige novo CT correspondente (especificação e teste andam juntos).

## Alternativas rejeitadas

1. **Regras só documentadas + code review** — modelo legado; falhou contra imports dinâmicos e concatenação de migrations.
2. **Lint genérico** — não expressa contratos de domínio (snapshot-antes-de-update, integridade pós-escrita, sentinelas visuais).
3. **Testes por regex sobre o fonte** — é o modelo frágil atual (risco 7); quebra com movimentação de arquivos e não entende imports dinâmicos.
