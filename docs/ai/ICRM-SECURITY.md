# ICRM-SECURITY.md — Missão 019 (ICRM Foundation), verificação de segurança

## 1. Least privilege

- Escopo de collection (`icrmScope.js`): somente `read`, somente 5 collections do domínio CRM.
 `clientes`/`contratos`/`proposta_itens`/`leads_catalogos` deliberadamente ausentes.
- Campo (LGPD): toda função de resumo (`resumirLead`/`resumirEstudoComercial`/`resumirProposta`) exclui contato pessoal, dado próximo de saúde, financeiro e texto livre — mesmo para identidade INTERNA.

## 2. Policy Layer / Permission Model

`icrmFoundation.js::autorizarExecucaoIcrm` lança `PolicyDenyError` se o ICRM não estiver registrado ou estiver inativo (kill switch) — nunca "sucesso parcial".

## 3. Network Identity

Conta técnica e cliente PocketBase PRÓPRIOS — nunca reutiliza credenciais de IOPS/IESC/ICON/IPAD/
IWA (`ICRM-IDENTITY.md` §2). Provisionamento operacional real ainda PENDENTE (PD-48) — mecanismo
100% implementado e testado.

## 4. Domain Authorization

Ver `ICRM-AUTHORIZATION.md` — matriz completa, 15 testes dedicados, zero caminho por
nome/telefone/e-mail/texto.

## 5. Tool Registry

6 tools, todas `modo:'read'`, todas `recebeIdentidade:true`.

## 6. Auditoria (enunciado, seção 9)

Herdada de `isaAudit.js` (Missão 011, inalterado): `agentId`, `actorId`, `correlationId`, `intent`, `route`, `tools`, `resultado`, `erros`, `timestamps`.

## 7. Kill switch

`agentes_tecnicos.ativo` é a fonte de verdade real; `sincronizarAtivo` mantém o Agent Registry em memória alinhado.

## 9. LGPD

Nenhum dado de saúde (`avaliacao_inicial`), financeiro (`valor_total`/`pricing_atual`/
`memoria_calculo`) ou contato pessoal (`telefone`/`whatsapp`/`email`) é exposto por nenhuma das 6
tools, em nenhum nível de acesso.

## 10. Cobertura de testes exigida pelo enunciado (seção 11) — mapeamento

| Cenário exigido | Onde está coberto |
|---|---|

## Atualização (Missão 047) — "bloqueia escrita" não é mais absoluto

> Aditivo — a tabela acima descreve corretamente a garantia da Missão 019. Desde a Missão 041, o
> escopo do ICRM ganhou uma exceção única e governada.

`protegerClienteIcrm`/`icrmScope.js` hoje permitem **um único** caminho de escrita:
`leads.update`, restrito por defesa de campo real (`@request.body.observacoes:isset`, migration
252) a gravar somente `observacoes` — qualquer outro campo ou collection continua bloqueado
exatamente como esta tabela descreve. O enforcement real dessa restrição é a API Rule do
PocketBase, não o escopo de código (achado de honestidade já registrado em
`ISA-GOVERNED-WRITE.md`). Ver `MISSAO-047-RELATORIO-FINAL.md` para o estado consolidado.
