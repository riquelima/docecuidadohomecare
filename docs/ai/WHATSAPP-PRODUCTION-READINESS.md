# WHATSAPP-PRODUCTION-READINESS.md — Gates de Produção (Missão 014)

> Enunciado, seção 6 (checklist) + seção 10 (GATES). "Não colocar secrets
> no repositório." Decisão de GO/NO-GO no relatório final desta missão
> (ver conversa) — este documento é a evidência técnica por trás dela.

## 1. Checklist técnico (enunciado, seção 6)

| Item | Estado | Evidência |
|---|---|---|
| Meta Business Manager / número verificado | **PENDENTE** | Ação operacional fora do repositório — nenhuma conta foi criada nesta missão |
| Webhook (endpoint HTTPS real) | **PENDENTE** | O código do webhook (`processarWebhookEntrada`) está pronto e testado; nenhum processo HTTP real foi colocado no ar (mesmo princípio de `apiChannelAdapter.iniciarServidorApi`, Missão 012 — capacidade em código, não deploy) |
| HTTPS | **PENDENTE** | Depende do endpoint acima existir |
| Secrets (App Secret, access token) | **Mecanismo VERIFICADO, valores PENDENTES** | `criarAdapterWhatsapp` exige `appSecret`/`accessToken` como config injetada, nunca hardcoded (fail-fast se ausente) — mesmo padrão de `pocketbaseClientOverride.js::criarClienteAgente` (conta técnica via variável de ambiente). Nenhum valor real existe no repositório |
| Assinatura HMAC | **VERIFICADO** | `verificarAssinaturaWebhook` implementada e testada (Missão 013), tempo constante |
| Tokens | **Mecanismo VERIFICADO** | Suporte a Bearer token via config; recomendação de token de System User permanente documentada (`WHATSAPP-PROVIDER-DECISION.md` §4, Missão 013) — nenhum token real provisionado |
| Templates homologados | **PENDENTE** | Nenhum catálogo existe; fallback fora da janela de 24h não implementado (PD-31, Missão 013) |
| Janela de 24h | **VERIFICADO (documentado)** | `WHATSAPP-PROVIDER-DECISION.md` §4 — comportamento do provider documentado, código sempre envia texto livre |
| Fallback fora da janela | **PENDENTE** | Depende do item "templates homologados" acima |
| Retries | **VERIFICADO** | `classificarErroEnvio` + retry classificado, testado (Missão 013) |
| Rate limits | **VERIFICADO (mecanismo)** | Rate limiter em memória de processo, testado; limites reais de produção (tier da conta Meta) são operacionais, não de código |
| Monitoramento | **PARCIAL** | Trilha de auditoria completa existe (`channelAudit.js`); nenhum painel/alerta real foi construído (ver `WHATSAPP-OPERATIONS.md` §2) |

## 2. Conta técnica de identidade (bloqueador de G1)

`iwaIdentity.buscarIdentidadePorTelefonePocketBase(pb)` é uma
implementação real, mas **nenhuma conta técnica de leitura para o IWA foi
provisionada** (mesmo padrão de `criarClienteAgente`, usado por
IOPS/IESC — uma nova linha em `agentes_tecnicos` mais uma API Rule
read-only escopada, que não foi criada nesta missão). Sem isso, em
produção real, toda identidade resolveria DESCONHECIDO — tecnicamente
seguro (nunca inventa um match), mas funcionalmente incompleto para o
objetivo desta missão. **PENDENTE** — decisão operacional de banco de
dados/produto, fora do escopo técnico puro.

## 3. GATES (enunciado, seção 10)

| Gate | Critério | Veredito |
|---|---|---|
| **G1 — identidade segura** | Mecanismo implementado, testado, nunca infere, nunca concede acesso por reconhecimento de número | **Mecanismo: VERIFICADO.** Wiring de produção (conta técnica real): **NOT VERIFIED** (§2) |
| **G2 — autorização** | Policy Layer existente aplicado; novo gate de canal negando por default | **VERIFIED** |
| **G3 — LGPD/privacy controls** | Controles técnicos (minimização, nunca gravar texto/mídia) | **Controles técnicos: VERIFIED.** Parecer formal do DPO: **NOT VERIFIED** (PD-07, `WHATSAPP-PRIVACY.md` §9) |
| **G4 — secrets/webhook** | Mecanismo nunca aceita secret hardcoded; endpoint real em produção | **Mecanismo: VERIFIED.** Endpoint/secrets reais de produção: **NOT VERIFIED** (§1) |
| **G5 — human handoff** | Contrato completo, testado | **VERIFIED** (contrato — não infraestrutura real de atendimento, fora do escopo por definição do próprio enunciado) |
| **G6 — auditoria** | Trilha completa, nunca grava conteúdo sensível | **VERIFIED** |
| **G7 — rollback/kill switch** | `sincronizarAtivo(false)` continua funcionando e é checado antes de qualquer novo gate desta missão | **VERIFIED** |
| **G8 — E2E** | Suíte completa cobrindo identidade/autorização/sessão/handoff/webhook/segurança, zero regressão | **VERIFIED** (372 testes, 372 verdes) |

## 4. Decisão

**NO-GO para produção real** — G1 (wiring de conta técnica), G3 (parecer
DPO) e G4 (Business Manager/webhook/secrets reais) têm componentes NOT
VERIFIED que dependem de ações operacionais/jurídicas fora do repositório,
nunca de código pendente. Toda a FUNDAÇÃO técnica (mecanismos G1-G8) está
implementada, testada e pronta para receber esses três insumos — nenhuma
reescrita de código é esperada para fechar os gates, apenas provisionamento
e decisão formal. Ver relatório final desta missão para o detalhamento
completo de RISCOS/PENDÊNCIAS/PRÓXIMA MISSÃO.
