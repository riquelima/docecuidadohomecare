# 07 — BRAND LAYER · Especificação da Camada de Marca e do CompanyTheme

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação. Cláusulas: §0 do Stability Contract (REGRA FUNDAMENTAL), SC-BRD-01..04, SC-ARQ-05..06, SC-FUND-01..03, CT-03.

---

## 1. Papel

A Brand Layer é a **única** ponte entre dados institucionais e documentos (SC-BRD-02). Ela resolve `organization_settings` (única fonte de dados de empresa — DDS-0 §1.7) em um **CompanyTheme**, que preenche os tokens de identidade e os slots de marca do Master Layout em tempo de geração/render.

Modelo de implantação (declaração DDS-0.7A, achado AR-23): a SDP é **single-tenant por instância** — um CompanyTheme por implantação, resolvido de `organization_settings` (slug main). "Implantação para outra empresa" significa outra instância com seus próprios dados; multi-tenancy em instância única está **fora do escopo** da SDP v1.x e nunca deve ser assumida.

Consequência direta: o DDS, o Engine, os templates e os componentes referenciam apenas **slots** — nunca valores (SC-ARQ-06). Trocar de empresa (rebranding/nova implantação) altera apenas dados em `organization_settings`; zero mudança em código, template, componente ou token estrutural (SC-BRD-04 — teste conceitual de aceitação).

## 2. CompanyTheme — contrato de dados

O CompanyTheme é o objeto resolvido, imutável durante um render, com os seguintes grupos:

| Grupo | Campos | Tipo/contrato | Consumidores |
|---|---|---|---|
| **Identidade visual** | `logo` | referência de imagem (asset gerenciado; nunca data-URI embutido em template — anti-padrão migs 077/085) + dimensões declaradas | slot do `DocHeader`, `Cover` |
| | `colors` | valores para os slots `color.brand.primary/secondary/accent` (`06_DESIGN_TOKENS.md` §2.1) | tokens de identidade |
| | `typography` | famílias para `typography.brand.heading/body` (opcional; ausência ativa o fallback tipográfico **estrutural** do DDS) | tokens de identidade |
| **Identidade institucional** | `companyName` | nome fantasia (texto) | slot do `DocHeader`, `Cover` |
| | `slogan` | texto opcional | slot do `DocHeader` |
| | `legalName` | razão social (texto) | slot do `DocFooter`, `SignatureBlock` (papel `empresa`) |
| | `cnpj` | documento fiscal (texto validado por formato; formatação de exibição é do Formatting) | slot do `DocFooter`, `SignatureBlock` |
| | `address` | endereço estruturado (logradouro, número, complemento, cidade, UF, CEP) | slot do `DocFooter` |
| | `contacts` | telefones, e-mail, site, WhatsApp (lista tipada) | slot do `DocFooter`, Export/Email |

Regras do contrato:

1. **Campos obrigatórios** para render: `logo`, `companyName`, `legalName`, `cnpj`. Ausência = `ERR_BRAND_AUSENTE`/`ERR_BRAND_INCOMPLETO` — **erro de geração, nunca fallback silencioso** (SC-ARQ-05). Não existe "documento sem marca".
2. **Campos opcionais** (`slogan`, `typography`, itens de `contacts`): a omissão é um estado válido declarado no contrato do slot (o slot renderiza vazio de forma prevista pelo Master Layout) — diferente de fallback para valor embutido, que é proibido.
3. O CompanyTheme alimenta também o namespace `empresa` do contexto de placeholders (`10_PLACEHOLDER_ENGINE.md`) — elimina o acoplamento legado `documentContextBuilder → branding.js` (DDS-0 §4.3).

## 3. Contrato Brand Layer ↔ DDS

1. O DDS declara os **slots** (tokens de identidade + slots de marca do Master Layout) com tipo e obrigatoriedade; a Brand Layer os **preenche** — direção única.
2. O DDS jamais lê `organization_settings`; a Brand Layer jamais define aparência estrutural.
3. A resolução ocorre **em tempo de geração/render** (SC-ARQ-06): nada de marca é gravado dentro de template ou componente; documentos materializados registram a **referência** da versão de marca utilizada (rastreabilidade), conforme política de snapshot definida na DDS-1 — **definida no B8** (gate G-AR08, resolução aditiva MINOR, `04_DOCUMENT_API.md` §3.0.1): a versão de marca é o **snapshot integral e imutável do CompanyTheme resolvido no instante da geração**, anexado à tríade de materialização do documento — nunca uma segunda leitura futura de `organization_settings` (que pode já ter mudado). `origem` (§2) permanece dentro do snapshot só para auditoria.
4. **Fixtures e previews** (Studio, testes, suíte-sentinela) obtêm marca por uma **Brand Layer de teste** com dados neutros (SC-BRD-03, SC-GLD-04) — anti-padrão de referência: `documentPreviewSample.js:72-77`.
5. Validação da Brand Layer é fail-closed e coberta por CT-03 (nenhum dado de implantação fora dela).

## 4. Fluxo de resolução

```
organization_settings (slug main)
 │ (leitura exclusiva da Brand Layer)
 ▼
 Brand Layer — valida contrato (obrigatórios, tipos, formatos)
 │
 ▼
 CompanyTheme (imutável por render)
 ├─► tokens de identidade (color.brand.*, typography.brand.*)
 ├─► slots do Master Layout (DocHeader/DocFooter/Cover/SignatureBlock)
 └─► namespace `empresa` do contexto de placeholders
```

## 5. Restrições

Proibido: qualquer valor de empresa em código/tokens/templates/componentes/fixtures (CT-03); logo como data-URI embutido em artefato do DDS; múltiplas fontes de dados institucionais (só `organization_settings`); cache de CompanyTheme que sobreviva a alteração dos dados sem invalidação verificável.

---

**Validação DDS-0.6**: contrato cobre todos os campos exigidos (logo, companyName, slogan, legalName, cnpj, address, contacts, colors, typography); coerente com §0/SC-BRD-01..04/SC-ARQ-05..06; elimina as quatro violações de agnosticidade da DDS-0 §8 Critério 3; nenhuma implementação.
