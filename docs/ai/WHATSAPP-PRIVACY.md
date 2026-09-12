# WHATSAPP-PRIVACY.md — LGPD / Privacidade do Canal WhatsApp (Missão 014)

> Enunciado, seção 3: minimização, finalidade, retenção, logs, mídia,
> dados sensíveis, exposição em mensagens, auditoria. "Identificar o que
> precisa de decisão formal do responsável por privacidade/DPO. Não
> inventar política jurídica. Tudo não confirmado = PENDENTE."
>
> Este documento é uma **revisão técnica**, não um parecer jurídico —
> nenhuma afirmação aqui substitui uma decisão formal do responsável por
> privacidade/DPO da organização (PD-07, aberta desde a Missão 010,
> **continua PENDENTE**, sem mudança nesta missão).

## 1. Minimização

| Dado | O que é coletado | O que NUNCA é coletado |
|---|---|---|
| Identidade (`iwaIdentity.js`) | `tipo`, `id`, `organizacaoId` de um cadastro já existente (via `id,status` — least privilege, ver `IWA-IDENTITY.md` §3) | Nome, CPF, endereço, ou qualquer outro campo do cadastro — a busca nunca pede mais que o necessário para desambiguar |
| Mensagem (texto) | Processada em memória para roteamento/resposta | Nunca persistida em nenhuma trilha de auditoria (`isaAudit.js`/`channelAudit.js`, ambas testadas explicitamente) |
| Mídia | Ponteiro (`mediaId`/`mimeType`) | Conteúdo binário — `baixarMidia()` existe mas nunca é chamada automaticamente (ver §5) |
| Sessão (`iwaSession.js`) | Metadados de roteamento (domínio, resultado, direção) | Texto de mensagem, ID de registro transacional |

## 2. Finalidade

Toda coleta desta missão serve exclusivamente a: (a) rotear a mensagem ao
domínio correto, (b) responder ao usuário, (c) manter uma trilha
auditável do que aconteceu. Nenhum dado é coletado para finalidade
secundária (ex.: perfil de marketing, scoring) — reforçado pelo NÃO FAZER
desta e da Missão 013 (nenhuma automação comercial).

## 3. Retenção

**PENDENTE** — nenhuma política de retenção/expurgo foi definida nesta
missão para nenhuma das trilhas em memória (`isaAudit.js`,
`channelAudit.js`, `iwaSession.js`, `iwaHandoff.js`) nem para dados que,
numa produção real, precisariam ser persistidos (hoje tudo é em memória
de processo — perdido a cada restart, o que é uma forma degenerada de
retenção zero, mas não substitui uma política real quando isto migrar
para persistência). Decisão formal necessária: por quanto tempo um
registro de auditoria de canal deve ser mantido, e onde (collection real
vs. sistema de logs externo).

## 4. Logs

`channelAudit.js`/`isaAudit.js` nunca gravam o texto de mensagens
(testado explicitamente em múltiplas suítes desde a Missão 011). Logs de
aplicação (`console.error` em `policyLayer.js`, por exemplo) não foram
auditados nesta missão quanto a vazamento de dado sensível — **PENDENTE**,
recomendação: revisão de todos os `console.*` do `agent-runtime` antes de
produção real.

## 5. Mídia

Reafirmado de `WHATSAPP-INBOUND.md` §3 (Missão 013), sem alteração: mídia
recebida é normalizada como ponteiro, nunca baixada automaticamente.
Política formal de armazenamento/retenção/eliminação/acesso/auditoria
para quando `baixarMidia()` passar a ser chamada continua **PENDENTE**
(PD-32, Missão 013) — este documento não a inventa.

## 6. Dados sensíveis

Nenhum dado de saúde, financeiro ou de menor é lido, inferido ou
armazenado por nenhum módulo desta missão. A resolução de identidade
(`iwaIdentity.js`) nunca lê campos além de `id`/`status` das collections
de cadastro — nunca `pagamentos_cuidadoras`, `contratos`, ou qualquer
campo clínico de `pacientes`.

## 7. Exposição em mensagens

A mensagem de negação de autorização (`mensagemDeNegacaoIwa()`) é
genérica por design — nunca revela se o número está bloqueado,
desabilitado, ou ambíguo (testado explicitamente). Respostas da ISA
(Missão 011, inalterado) já seguem a mesma disciplina de nunca vazar
detalhe interno de outro remetente/tenant (herdado da Missão 012).

## 8. Auditoria

Ver `IWA-OBSERVABILITY.md` (Missão 013) e o novo evento
`AUTORIZACAO_NEGADA` (Missão 014) — toda decisão de acesso, negada ou
permitida, deixa um registro com `correlationId`, status de identidade
(nunca o objeto completo) e resultado.

## 9. O que precisa de decisão formal do DPO/responsável por privacidade

1. Política de retenção para as trilhas de auditoria (§3).
2. Base legal para tratar o telefone do WhatsApp como identificador de
 cliente/cuidadora/paciente (provavelmente execução de contrato/
 consentimento — não confirmado, decisão jurídica).
3. Política de armazenamento de mídia, se/quando `baixarMidia()` for
 habilitada (PD-32).
4. Revisão de logs de aplicação quanto a vazamento de dado sensível (§4).
5. Prazo de resposta a uma eventual solicitação de titular de dados
 (LGPD Art. 18) envolvendo uma conversa de WhatsApp — infraestrutura
 para atender isso não existe hoje.

Nenhum destes itens foi resolvido nesta missão — todos ficam PENDENTE,
listados explicitamente para que uma decisão formal possa ser tomada,
nunca inferidos ou assumidos como resolvidos.
