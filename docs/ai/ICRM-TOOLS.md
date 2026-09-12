# ICRM-TOOLS.md — Missão 019 (ICRM Foundation), Tool Registry

Todas as 6 tools: `modo: 'read'`, `recebeIdentidade: true`. Nenhuma escreve, nenhuma existe como
stub de escrita.

## 1. `consultarLead({ identidade, leadId })`

Service real: `leadService.buscarPorId`. Resumo devolvido: `id`, `codigo`, `nome`, `status`,
`temperatura`, `origem`, `estudoComercialId`. Deliberadamente EXCLUI `telefone`/`whatsapp`/`email`
(contato pessoal), `observacoes`/`tags` (texto livre) e `timeline` (histórico bruto). Registrada
PRIMEIRO — é a tool escolhida pelo roteamento genérico da ISA (`escolherToolDeConsulta`).

## 2. `localizarLead({ identidade, criterio: { codigo, leadId } })`

Service real: `leadService.buscarPorId`/`listar`. Aceita `codigo` (identificador presentable,
não-pessoal — mesmo papel de `contratos.numero` em `iconAgent.js`) ou `leadId`. **Restrita a
identidade interna sempre** — mais rígida que `localizarContratos` (que permite paciente próprio),
porque nenhuma identidade externa tem vínculo indexado a lead (ver `ICRM-AUTHORIZATION.md` §3).

## 3. `consultarStatusLead({ identidade, leadId })`

Service real: `leadService.buscarPorId`. Devolve somente `leadId`/`status` — responde "qual o
status desse lead?" sem expor mais nada.

## 4. `consultarEstudoComercial({ identidade, estudoComercialId })`

Service real: `estudoComercialService.buscarPorId`. Resumo: `id`, `numeroEstudo`, `versao`,
`vigente`, `status`, `origem`, `cidade`. Deliberadamente EXCLUI `avaliacao_inicial` (JSON próximo
de dado de saúde), `plano_assistencial_estudo`/`simulacoes`/`pricing_atual`/`memoria_calculo`
(financeiro/cálculo), `lead_referencia`/`responsavel_referencia`/`paciente_nome_referencia`
(snapshot com dado pessoal), `documentos`/`observacoes`. "Existe estudo comercial para esse lead?"
é respondida com o campo `estudoComercialId` já devolvido por `consultarLead` — nenhuma segunda
forma de busca inventada.

## 5. `consultarProposta({ identidade, propostaId })`

Service real: `proposalsService.propostas.buscarPorId`. Resumo: `id`, `numeroProposta`, `status`,
`dataEmissao`, `validade`, `versao`, `estudoComercialId`, `contratoId`. Deliberadamente EXCLUI
`valor_total` (financeiro), `cliente`/`paciente` (texto livre com nome), `observacoes`,
`criado_por`. `contratoId` é mantido DELIBERADAMENTE — mecanismo de encadeamento multi-domínio
futuro (`CRM-DOMAIN-MAP.md` §8), não uma cadeia implementada. **Única tool do domínio com caminho
PROPRIO externo** (`tipo: 'paciente'` + `paciente_id` batendo).

## 6. `consultarHistoricoComercial({ identidade, tipoEntidade, entidadeId })`

Service real: `timelineService.listarPorEntidade`. `tipoEntidade` ∈ `{'lead', 'estudo_comercial',
'proposta'}`. **A autorização é SEMPRE verificada na entidade subjacente primeiro** — nunca lista
eventos sem antes confirmar que a identidade pode ver a entidade dona do histórico (senão seria um
canal lateral para contornar `icrmAuthorization.js`). Devolve apenas uma CONTAGEM
(`totalEventos`), nunca o conteúdo textual dos eventos — mesma decisão de least privilege de
`ipadAgent.js::consultarPendencias`.

## 7. Collections deliberadamente fora do escopo

`leads_catalogos` (catálogo de validação, não precisa ser lido para um resumo); `proposta_itens`
(itens de linha — nenhuma tool expõe detalhe de item); `clientes`/`contratos` (domínio do ICON/
futuro domínio de Clientes — enunciado, seção 12, "não alterar cliente"; por extensão de least
privilege, nem ler).
