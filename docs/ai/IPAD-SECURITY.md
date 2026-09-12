# IPAD-SECURITY.md — Segurança do Agente IPAD (Missão 018)

> Enunciado, seções 6, 12. Mesma estrutura de `ICON-SECURITY.md` (Missão
> 015), adaptada para um agente cujo domínio é dado pessoal sensível
> (paciente) e que participa de um fluxo multiagente dependente.

## 1. Least privilege (Client Guard)

`ipadScope.js` concede **somente leitura**, em 2 collections: `pacientes`, `documento_vinculos`. Deliberadamente AUSENTES: `clientes`, `contratos`, `atendimentos`, qualquer collection financeira — o IPAD nunca precisa delas para nenhuma das suas 5 tools.

## 2. Duas camadas de autorização, nunca confundidas

Ver `IPAD-AUTHORIZATION.md` §1 para a matriz completa das 4 camadas
(Agent Identity, Network Identity, Domínio, Domain Authorization de
entidade). Resumo: Policy Layer decide "o IPAD pode executar esta AÇÃO
agora"; `ipadAuthorization.js` decide "esta IDENTIDADE pode ver ESTE
paciente" — a primeira nunca substitui a segunda.

## 3. Minimização de campos — LGPD (least privilege mesmo após autorização concedida)

`resumirPaciente()` (`ipadAgent.js`) exclui DELIBERADAMENTE, em TODAS as 5
tools (mesmo para identidade `INTERNO`, já autorizada):

- `diagnostico` — dado de saúde (LGPD, dado sensível por natureza)
- `cpf_responsavel`, `telefone_responsavel`, `email_responsavel` — dado
 pessoal de terceiro
- todo campo financeiro (`valor_diario`, `valor_*`, `tipo_cobranca`, etc.)

`consultarDadosAutorizados` acrescenta apenas 3 campos NÃO-clínicos/NÃO- financeiros (data de nascimento, número/status de contrato) — continua excluindo os itens acima. Nenhuma tool desta missão expõe dado clínico ou financeiro do paciente — decisão explícita, não uma omissão (ver `IPAD-SPECIFICATION.md` §2, item 5, e `DECISIONS.md`).

## 5. Busca (`localizarPaciente`) — proteção contra "fishing"

Aceita SOMENTE `pacienteId` já resolvido — nunca nome/telefone/CPF/texto
livre (enunciado, seção 4, requisito mais estrito que o do ICON, que ao
menos aceita `numero` de contrato como identificador não-pessoal). Exige
identidade `CONFIRMADO`; nega busca de paciente de terceiro mesmo para
identidade tipo `paciente`.

## 7. Auditoria

Cada invocação do IPAD via ISA deixa, na trilha de nível ISA
(`isaAudit.js`, inalterado) e no `timeline` do fluxo multiagente
(`isa/isaPatientScaleFlow.js`): `correlationId` próprio (`corr:IPAD:...`),
`actorId` (`agente:ipad`), a tool usada, e o resultado consolidado —
**nunca o conteúdo sensível do paciente**.

## 8. Zero bypass

O gate de entidade (`ipadAuthorization.js`) roda DEPOIS do Policy Layer mas SEMPRE ANTES de qualquer dado ser retornado.

## 9. Kill switch / rollback

Idêntico ao padrão de IOPS/IESC/ICON/IWA: `sincronizarAtivo(false)` desativa o IPAD imediatamente (em memória) — próxima chamada a `autorizarExecucaoIpad` lança `PolicyDenyError` antes de qualquer tool ser chamada, e, na cadeia multiagente, interrompe o fluxo inteiro em `FALHA_IPAD` sem que IESC/IOPS sejam sequer invocados.

## 10. LGPD — resumo de conformidade desta missão

| Requisito | Como é atendido |
|---|---|
| Minimização de dados | `resumirPaciente()` — nunca expõe diagnóstico/CPF/financeiro |
| Vínculo/autorização comprovável | `ipadAuthorization.js` — nunca por nome/telefone/CPF/texto |
| Auditoria | `isaAudit.js` + `timeline` do fluxo multiagente — nunca conteúdo sensível |
| Least privilege de rede | `ipadScope.js` — 2 collections, ambas `read` |
| Least privilege de rede (camada de identidade) | conta técnica própria (`IPAD-IDENTITY.md` §2), provisionamento real PENDENTE (PD-46) |

## 11. Estado de implementação

Todos os itens da seção 12 (Segurança) do enunciado implementados e
testados. Ver `AUTONOMY-MATRIX.md` §9 e `DECISIONS.md` §52 para as
decisões desta missão.
