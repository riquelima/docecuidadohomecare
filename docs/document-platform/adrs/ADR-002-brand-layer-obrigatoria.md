# ADR-002 — Brand Layer Obrigatória

> 2026-07-14 · Status: **Aceito** (homologado na DDS-0.5). Cláusulas: SC-ARQ-05..06, SC-BRD-01..04 · Especificação: `07_BRAND_LAYER.md`.

## Contexto

Com o DDS agnóstico à empresa (ADR-001), a identidade precisa entrar por algum canal. O legado usava fallbacks embutidos (`COMPANY_NAME` como fallback de EMPRESA no `documentContextBuilder`) — um mecanismo que mascara ausência de configuração e reintroduz hardcode pela porta dos fundos. Fallback silencioso foi a causa direta de documentos com marca errada/embutida.

## Decisão

Nenhum documento é renderizado sem uma **Brand Layer resolvida** em CompanyTheme. Não existe "documento sem marca": ausência ou incompletude do CompanyTheme (campos obrigatórios: logo, companyName, legalName, cnpj) é **erro de geração** (`ERR_BRAND_AUSENTE`, fail-closed) — nunca fallback silencioso para valores embutidos. A Brand Layer é a única ponte `organization_settings` → CompanyTheme → tokens de identidade + slots de marca + namespace `empresa` do contexto.

## Consequências

- Impossível gerar documento com marca embutida ou ausente sem detecção imediata.
- Setup de implantação passa a exigir `organization_settings` completo antes do primeiro documento — custo aceito conscientemente.
- Fixtures/previews/testes usam Brand Layer de teste (SC-BRD-03); a suíte-sentinela roda com marca neutra (SC-GLD-04).
- Campos opcionais (slogan, tipografia de marca) têm omissão como estado válido do slot — distinto de fallback proibido.

## Alternativas rejeitadas

1. **Fallback para marca padrão embutida** — modelo legado; mascara erro de configuração e viola ADR-001.
2. **Brand opcional por tipo de documento** — criaria duas classes de documento e caminhos de render divergentes; complexidade sem benefício.
3. **Marca gravada no template** — congela identidade em artefato versionado errado; rebranding exigiria reescrever templates.
