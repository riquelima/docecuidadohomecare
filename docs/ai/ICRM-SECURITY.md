# Segurança do Agente ICRM

## 1. Least privilege

- Escopo de collection (`icrmScope.js`): somente `read`, somente 5 collections do domínio CRM.
 `clientes`/`contratos`/`proposta_itens`/`leads_catalogos` deliberadamente ausentes.
- Campo (LGPD): toda função de resumo (`resumirLead`/`resumirEstudoComercial`/`resumirProposta`) exclui contato pessoal, dado próximo de saúde, financeiro e texto livre — mesmo para identidade INTERNA.

## 2. Policy Layer / Permission Model

`icrmFoundation.js::autorizarExecucaoIcrm` lança `PolicyDenyError` se o ICRM não estiver registrado ou estiver inativo (kill switch) — nunca "sucesso parcial".

## 3. Network Identity

Conta técnica e cliente PocketBase PRÓPRIOS — nunca reutiliza credenciais de IOPS/IESC/ICON/IPAD/
IWA (`ICRM-IDENTITY.md` §2). O mecanismo está implementado; o provisionamento operacional da conta
técnica real continua PENDENTE.

## 4. Domain Authorization

Ver `ICRM-AUTHORIZATION.md` — matriz completa, zero caminho por
nome/telefone/e-mail/texto.

## 5. Tool Registry

7 tools `modo:'read'` mais `atualizarObservacoesLead` (`modo:'write'`, exceção única descrita
abaixo). Todas `recebeIdentidade:true`.

## 6. Auditoria

Herdada de `isaAudit.js`: `agentId`, `actorId`, `correlationId`, `intent`, `route`, `tools`, `resultado`, `erros`, `timestamps`.

## 7. Kill switch

`agentes_tecnicos.ativo` é a fonte de verdade real; `sincronizarAtivo` mantém o Agent Registry em memória alinhado.

## 9. LGPD

Nenhum dado de saúde (`avaliacao_inicial`), financeiro (`valor_total`/`pricing_atual`/
`memoria_calculo`) ou contato pessoal (`telefone`/`whatsapp`/`email`) é exposto por nenhuma das
tools de leitura, em nenhum nível de acesso.

## 10. A única escrita permitida

`protegerClienteIcrm`/`icrmScope.js` permitem **um único** caminho de escrita: `leads.update`,
restrito por defesa de campo real (`@request.body.observacoes:isset`, migration 252) a gravar
somente `observacoes`. Qualquer outro campo ou collection permanece bloqueado. O enforcement real
dessa restrição é a API Rule do PocketBase, não o escopo de código — ver `ISA-GOVERNED-WRITE.md`.
