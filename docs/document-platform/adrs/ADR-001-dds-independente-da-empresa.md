# ADR-001 — DDS Independente da Empresa

> 2026-07-14 · Status: **Aceito** (homologado na DDS-0.5 — §0 do Stability Contract, REGRA FUNDAMENTAL). Cláusulas: SC-FUND-01..03 · Teste: CT-03.

## Contexto

A auditoria DDS-0 comprovou dados de empresa incrustados no pipeline documental: logo em data-URI e "Doce Cuidado Home Care" no cabeçalho (migs 077/085/116); razão social GWF + CNPJ literais no rodapé (mig 116:49-50); `COMPANY_NAME` de `branding.js` importado dentro do motor (`documentContextBuilder.js:25`); fixtures hardcoded (`documentPreviewSample.js:72-77`); registro de layout nomeado "Layout Padrão — Doce Cuidado". Consequência: rebranding ou nova implantação exigiria editar código, migrations e HTML — inaceitável para uma plataforma.

## Decisão

O DDS (Design Tokens, Master Layout, Component Library) e o Document Engine são **100% agnósticos à empresa**. Nenhum nome, razão social, CNPJ, logo, endereço, contato, slug, cor "da marca" ou dado de implantação pode existir em código, template, componente, token estrutural ou migration da SDP. Identidade e dados institucionais entram exclusivamente pela Brand Layer/CompanyTheme (ADR-002), alimentada por `organization_settings`.

## Consequências

- Rebranding/nova implantação = alteração apenas de dados (SC-BRD-04) — teste conceitual de aceitação da plataforma.
- Tokens dividem-se em estruturais (neutros) e de identidade (slots preenchidos em render).
- Fixtures/previews usam Brand Layer de teste com dados neutros.
- Custo: toda renderização exige resolução de marca; ausência é erro (fail-closed, ADR-002).
- Proteção executável: CT-03 varre a SDP por padrões de empresa; as violações da DDS-0 são a lista de referência.

## Alternativas rejeitadas

1. **Configuração parcial (só logo/cores configuráveis)** — mantém textos legais no código; a DDS-0 provou que é exatamente onde o hardcode se acumula.
2. **Constantes centralizadas de branding (`branding.js`)** — é o modelo legado; centraliza mas não desacopla: o motor continua conhecendo a empresa.
3. **Fork por implantação** — multiplicaria manutenção e divergência; contraria o objetivo de plataforma.
