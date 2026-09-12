# ICRM-SECURITY.md — Missão 019 (ICRM Foundation), verificação de segurança

## 1. Least privilege

- Escopo de collection (`icrmScope.js`): somente `read`, somente 5 collections do domínio CRM.
 `clientes`/`contratos`/`proposta_itens`/`leads_catalogos` deliberadamente ausentes.
- Campo (LGPD): toda função de resumo (`resumirLead`/`resumirEstudoComercial`/`resumirProposta`)
 exclui contato pessoal, dado próximo de saúde, financeiro e texto livre — mesmo para identidade
 INTERNA. Verificado por asserção negativa em `icrmAgent.test.js` (nenhum campo sensível vaza no
 resumo) e em `icrmIsa.e2e.test.js` (`JSON.stringify` da auditoria nunca contém o código do lead).

## 2. Policy Layer / Permission Model

`icrmFoundation.js::autorizarExecucaoIcrm` lança `PolicyDenyError` se o ICRM não estiver
registrado ou estiver inativo (kill switch) — nunca "sucesso parcial". Classificação fixa em LOW;
qualquer `nivelAcao` acima de LOW é negado (`icrmIsaIntegration.test.js`).

## 3. Network Identity

Conta técnica e cliente PocketBase PRÓPRIOS — nunca reutiliza credenciais de IOPS/IESC/ICON/IPAD/
IWA (`ICRM-IDENTITY.md` §2). Provisionamento operacional real ainda PENDENTE (PD-48) — mecanismo
100% implementado e testado.

## 4. Domain Authorization

Ver `ICRM-AUTHORIZATION.md` — matriz completa, 15 testes dedicados, zero caminho por
nome/telefone/e-mail/texto.

## 5. Tool Registry

6 tools, todas `modo:'read'`, todas `recebeIdentidade:true`. Registro idempotente (chamar duas
vezes não duplica — `icrmTools.test.js`).

## 6. Auditoria (enunciado, seção 9)

Herdada de `isaAudit.js` (Missão 011, inalterado): `agentId`, `actorId`, `correlationId`,
`intent`, `route`, `tools`, `resultado`, `erros`, `timestamps`. Verificado por teste dedicado que
a auditoria nunca carrega o código/nome do lead consultado (`icrmIsa.e2e.test.js`).

## 7. Kill switch

`agentes_tecnicos.ativo` é a fonte de verdade real; `sincronizarAtivo` mantém o Agent Registry em
memória alinhado. Agente inativo nega ANTES de qualquer chamada de tool (`icrmIsaIntegration.test.js`).

## 8. Cross-domain denial

Identidade `tipo:'cliente'` negada em `lead`/`estudo_comercial`/`proposta`; identidade
`tipo:'paciente'` de OUTRA proposta negada na própria proposta (`icrmAgent.test.js`,
`icrmAuthorization.test.js`).

## 9. LGPD

Nenhum dado de saúde (`avaliacao_inicial`), financeiro (`valor_total`/`pricing_atual`/
`memoria_calculo`) ou contato pessoal (`telefone`/`whatsapp`/`email`) é exposto por nenhuma das 6
tools, em nenhum nível de acesso.

## 10. Cobertura de testes exigida pelo enunciado (seção 11) — mapeamento

| Cenário exigido | Onde está coberto |
|---|---|
| registro | `icrmFoundation.test.js` |
| identidade / network identity | `icrmFoundation.test.js` §Network Identity, `ICRM-IDENTITY.md` |
| autorização | `icrmAuthorization.test.js` (15) |
| tools | `icrmTools.test.js`, `icrmAgent.test.js` |
| routing | `isaRoutingCrm.test.js` |
| ISA→ICRM | `icrmIsaIntegration.test.js`, `icrmIsa.e2e.test.js` |
| entidade inexistente | `icrmAgent.test.js` (NAO_ENCONTRADO), `icrmIsa.e2e.test.js` |
| entidade ambígua | `icrmAgent.test.js::localizarLead` (AMBIGUO) |
| usuário não autorizado | `icrmAuthorization.test.js`, `icrmIsa.e2e.test.js` |
| cross-domain | `icrmAgent.test.js::consultarProposta` (paciente de outra proposta) |
| tool deny / policy deny | `icrmIsaIntegration.test.js` |
| timeout | `icrmIsaIntegration.test.js` |
| erro | `icrmAgent.test.js` (ERRO estruturado do Service de timeline) |
| auditoria / correlationId / actorId | `icrmIsaIntegration.test.js`, `icrmIsa.e2e.test.js` |
| zero bypass / zero side effects | `icrmFoundation.test.js::protegerClienteIcrm` (bloqueia escrita e collections fora do escopo) |
| E2E completo | `icrmIsa.e2e.test.js` (8 cenários, incluindo multi-domínio) |

## Atualização (Missão 047) — "bloqueia escrita" não é mais absoluto

> Aditivo — a tabela acima descreve corretamente a garantia da Missão 019. Desde a Missão 041, o
> escopo do ICRM ganhou uma exceção única e governada.

`protegerClienteIcrm`/`icrmScope.js` hoje permitem **um único** caminho de escrita:
`leads.update`, restrito por defesa de campo real (`@request.body.observacoes:isset`, migration
252) a gravar somente `observacoes` — qualquer outro campo ou collection continua bloqueado
exatamente como esta tabela descreve. O enforcement real dessa restrição é a API Rule do
PocketBase, não o escopo de código (achado de honestidade já registrado em
`ISA-GOVERNED-WRITE.md`). Ver `MISSAO-047-RELATORIO-FINAL.md` para o estado consolidado.
