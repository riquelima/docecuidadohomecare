# ISA-INTEGRATION-ARCHITECTURE.md — Missão 037C

> **CONSOLIDAÇÃO + EXTENSÃO.** Duas categorias de integração do enunciado (seção 16) já têm
> arquitetura real e madura — este documento não as reescreve, aponta para elas — e formaliza o
> padrão de adapter para as categorias ainda sem nenhum código (Marketing, Financeiro, Documentos,
> Governo/Fiscal), generalizando o MESMO padrão já comprovado nas duas primeiras.

## 1. O padrão já comprovado (duas vezes, independentemente)

| Categoria | Documento canônico | Padrão |
|---|---|---|
| Comunicação (WhatsApp) | `OMNICHANNEL-ARCHITECTURE.md`, `WHATSAPP-PROVIDER-DECISION.md` | `INGRESS → IDENTITY → INTENT → CONTEXT → ROUTING → ISA` — canal nunca determina domínio; provider isolado atrás de um adapter (`whatsappProvider.js`) |
| IA / LLM | `LLM-PROVIDER-ABSTRACTION.md` | `LLM Provider → NLU Adapter → ISA` — objeto plano registrado em `isaNluProviderRegistry.js`; nenhum SDK importado diretamente por código de orquestração |

**Achado central**: as duas integrações reais já implementadas seguem, independentemente, o MESMO
princípio — "nunca acoplar a ISA a um fornecedor específico; um adapter/registry troca o provider
sem tocar a lógica de orquestração." Isso não é coincidência de duas missões distintas (013 e 023) —
é evidência de que o princípio é a arquitetura correta a generalizar para as categorias ainda sem
código.

## 2. Modelo generalizado (aplicável às categorias sem código hoje)

```
DOMÍNIO/AGENTE (ex.: IFIN, IDOC, ICONT, IMG)
 ↓
INTEGRATION ADAPTER (interface estável, nunca o SDK do fornecedor)
 ↓
PROVIDER REGISTRY (troca de fornecedor sem alterar o agente — mesmo padrão de
 isaNluProviderRegistry.js)
 ↓
FORNECEDOR EXTERNO (banco, gateway, assinatura digital, Google Ads, Receita/governo, etc.)
```

Cada adapter deve declarar, no mínimo (mesma disciplina de `LLM-PROVIDER-ABSTRACTION.md` §1): um
`id` único, a operação suportada, e nunca vazar autenticação/formato do fornecedor para o agente que
o consome — a mesma garantia que hoje já existe entre `isaNluAdapter.js` e qualquer provider LLM.

## 3. Categorias do enunciado — estado real (nenhuma implementada, arquitetura pronta a reaproveitar)

| Categoria | Estado hoje | Observação |
|---|---|---|
| Comunicação (WhatsApp/e-mail/Telegram/portal/API/webhooks) | **Design congelado**, zero canal conectado em produção (`OMNICHANNEL-ARCHITECTURE.md` §2.1) | Reutilizar sem alteração |
| Marketing (Google Ads/Meta Ads/Analytics/SEO) | NOT_SCOPED | Nenhum agente IMG existe; adapter seguiria o modelo do §2 quando especificado |
| Financeiro (bancos/gateways/cobrança/conciliação) | NOT_SCOPED | Nenhum agente IFIN existe; risco CRITICAL já antecipado em `AUTONOMY-GOVERNANCE.md` — qualquer adapter financeiro nasce sob essa classificação, nunca LOW |
| Documentos (assinatura digital/armazenamento/geração) | NOT_SCOPED | `documento_vinculos` já existe como collection real, hoje só lida por IPAD (vínculo a paciente) — não é ainda um adapter de integração externa |
| Governo/Fiscal (serviços oficiais/contábil/fiscal/tributário) | SPECIFICATION ONLY (`ICONT-SPECIFICATION.md`) | Nenhum código; qualquer integração fiscal real herdaria risco HIGH/CRITICAL por natureza (dado fiscal, obrigação legal) |
| IA (LLMs/speech-to-text/OCR/embeddings/retrieval) | **Parcialmente implementada** — LLM via `LLM-PROVIDER-ABSTRACTION.md`; speech-to-text/OCR/embeddings/retrieval NOT_SCOPED | Um futuro adapter de OCR (ex.: para documentos de paciente) seguiria o mesmo registry-pattern |

## 4. Regra de governança para qualquer integração nova (reaproveitada, não nova)

Nenhuma integração externa nova concede automaticamente autonomia MEDIUM+ à capability que a usa —
a classificação de risco/autonomia continua vindo do teste objetivo de `ISA-RISK-MODEL.md` §1,
nunca da mera existência de um adapter. Nenhuma integração externa deve armazenar segredo fora do
padrão já usado por `agentCredentialsCatalog.js` (variável de ambiente, nunca hardcoded) — mesmo
risco MÉDIO já registrado em `ARCHITECTURAL-RISKS.md` RT-013, sem alteração aqui.

## Ver também

`OMNICHANNEL-ARCHITECTURE.md`, `WHATSAPP-PROVIDER-DECISION.md`, `LLM-PROVIDER-ABSTRACTION.md`,
`LLM-PROVIDER-DECISION.md`, `AGENT-CREDENTIALS.md`, `ISA-ENTERPRISE-CAPABILITY-MODEL.md` (campo
`integrations`).
