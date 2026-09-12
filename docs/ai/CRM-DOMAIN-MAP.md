# CRM-DOMAIN-MAP.md — Missão 019 (ICRM Foundation), DISCOVERY completo

Mapeamento do domínio comercial real, por leitura direta de migrations/Services/Engines —
classificado CONFIRMADO / INFERIDO / PENDENTE, conforme exigido pelo enunciado.

## 1. Collections reais (CONFIRMADO)

| Collection | Migration | Papel |
|---|---|---|
| `leads` | 036 | Cadastro do lead + timeline (JSON) |
| `lead_followups` | (referenciada em `leadService.js::COL_FUP`) | Follow-ups de um lead |
| `leads_catalogos` | (referenciada em `leadService.js::COL_CAT`) | Catálogo de valores válidos de origem/status/temperatura |
| `estudos_comerciais` | 034 | Versões de estudo comercial (avaliação, plano, pricing, simulações) |
| `propostas` | 007 (base) + 035/046/052/054 (expand) | Propostas comerciais |
| `proposta_itens` | (referenciada em `proposalsService.js::COL_ITEM`) | Itens de linha de uma proposta |
| `timeline_events` | (referenciada em `timelineService.js::COL`) | Timeline genérica por entidade |
| `clientes` | 040 | Cliente (pós-conversão de lead) — **fora do escopo do ICRM nesta missão** |

## 2. Campos-chave por collection (CONFIRMADO)

### `leads` (migration 036)
`codigo` (texto, presentable), `nome`, `telefone`/`whatsapp`/`email` (contato pessoal),
`cidade`/`estado`, `origem` (texto livre, validado por `leads_catalogos` em tempo de escrita),
`responsavel_id` (**TEXTO livre, não relation**), `status` (texto livre, validado pelo
`leadEngine`), `temperatura`, `observacoes`, `tags` (JSON), `data_primeiro_contato`/
`data_ultimo_contato`/`proximo_followup`, `estudo_comercial_id` (**RELATION real** para
`estudos_comerciais`), `timeline` (JSON).

### `estudos_comerciais` (migration 034)
`numero_estudo`, `versao`, `vigente` (bool), `status` (SELECT, 7 valores: `em_andamento`,
`avaliacao_pendente`, `simulacao`, `precificado`, `publicado`, `convertido`, `arquivado`),
`origem` (SELECT), `lead_referencia`/`responsavel_referencia` (**JSON snapshot, não relation**),
`paciente_nome_referencia` (**texto livre, não relation**), `avaliacao_inicial` (JSON, dado
próximo de saúde), `plano_assistencial_estudo`/`simulacoes`/`pricing_atual`/`memoria_calculo`
(JSON financeiro/cálculo), `documentos` (JSON), `responsavel_atual`/`criado_por` (texto),
`timeline` (JSON). **Nenhuma relation (FK) para `pacientes` ou `clientes`.**

### `propostas` (migration 007 + expand 035/046/052/054)
`numero_proposta`, `data_emissao`/`validade`, `cliente`/`paciente` (**texto livre**, distintos de
`paciente_id`), `paciente_id` (**RELATION real e indexada para `pacientes`** — migration 007,
`rel_pr_pacid`), `status` (SELECT — ver §3 abaixo), `valor_total` (financeiro), `versao`,
`origem`/`criado_por`, `contrato_id` (**RELATION real para `contratos`** — migration 007,
`rel_pr_contrato`), `estudo_comercial_id`/`estudo_versao` (migration 035), `lead_id`/`cliente_id`
(**TEXTO livre, não relation** — migration 046), `simulacao_id` (RELATION, migration 046).

### `clientes` (migration 040)
`lead_id` (**TEXTO livre, não relation**) — mesmo padrão já documentado por `ICON-SECURITY.md`
para `clientes`↔`contratos`/`pacientes`.

## 3. Máquinas de estado (CONFIRMADO, fonte JS — não a migration mais antiga)

- **Lead** (`leadEngine/index.js::STATUS_LEAD`, 8 estados): `novo_lead`, `contato_inicial`,
 `estudo_comercial`, `proposta_enviada`, `negociacao`, `ganho`, `perdido`, `cancelado`. Terminais:
 `ganho`/`cancelado`. `perdido` pode retornar a `negociacao`/`contato_inicial` (reabertura).
 Histórico: `simulacao`/`proposta_rascunho`/`contrato_rascunho`/`contrato_vigente` foram
 **REMOVIDOS** deste catálogo (ADR-CRM-004) — nunca tratar como estados válidos.
- **Estudo Comercial** (`estudos_comerciais.status`, migration 034, 7 estados): `em_andamento`,
 `avaliacao_pendente`, `simulacao`, `precificado`, `publicado`, `convertido`, `arquivado`.
- **Proposta** (`propostasShared.js::STATUS_PROPOSTA`, fonte JS mais atual — **9 estados**,
 diferente dos 7 da migration base): `rascunho`, `enviada`, `em_negociacao`, `aprovada`,
 `rejeitada`, `expirada`, `convertida`, `historica`, `processando_versionamento` (as últimas duas
 adicionadas pelas migrations 052/054).

## 4. Services reais reutilizados (CONFIRMADO — nenhum novo criado)

| Service | Funções de leitura usadas pelo ICRM |
|---|---|
| `leadService.js` | `buscarPorId`, `listar` |
| `estudoComercialService.js` | `buscarPorId` |
| `proposalsService.js::propostas` | `buscarPorId` |
| `timelineService.js` | `listarPorEntidade` |

`leadService.js` declara explicitamente no cabeçalho: "NUNCA calcula preço, NUNCA cria Paciente,
NUNCA cria Contrato, NUNCA cria Proposta, NUNCA cria Estudo Comercial" — mesma disciplina de
separação de responsabilidade que o ICRM herda (nenhuma tool cruza domínio).

## 5. Identidade (CONFIRMADO, `isaIdentity.js`)

`TIPOS_ENTIDADE_CONHECIDOS = ['cliente', 'cuidadora', 'paciente', 'profissional', 'colaborador',
'sistema']` — **não existe tipo de identidade `'lead'`**. Um lead é um prospecto pré-cliente, sem
canal de autoatenção nesta versão do sistema. Consequência direta para `ICRM-AUTHORIZATION.md`:
nenhuma identidade externa pode, estruturalmente, "ser" um lead.

## 6. Único vínculo indexado e confiável do domínio (achado central desta missão)

Em toda a superfície do domínio comercial (`leads`, `estudos_comerciais`, `propostas`), **apenas
`propostas.paciente_id`** é uma relation real e indexada para uma collection de identidade
(`pacientes`). Todos os demais campos que parecem um vínculo (`responsavel_id`, `lead_referencia`,
`responsavel_referencia`, `paciente_nome_referencia`, `cliente`, `paciente`, `lead_id`,
`cliente_id`) são texto livre ou JSON snapshot — nunca uma relation. Esta é a razão estrutural
pela qual `icrmAuthorization.js` nega, por padrão, qualquer identidade externa em `lead`/
`estudo_comercial`, e só permite PROPRIO em `proposta` para `tipo:'paciente'`.

## 7. Roteamento ISA (CONFIRMADO, `isaRouting.js`)

`MAPA_DOMINIO_AGENTE.CRM = 'ICRM'` e `{ dominio: 'CRM', palavras: ['lead', 'proposta', 'estudo
comercial', 'simulacao comercial', 'cliente novo'] }` já existem desde a Missão 011 — **zero
mudança de código nesta missão** (mesmo padrão já confirmado para `CONTRACTS→ICON`, Missão 015, e
`PATIENTS→IPAD`, Missão 018). Ver `isaRoutingCrm.test.js`.

## 8. Mecanismo multi-domínio futuro (enunciado, seção 7 — não implementado nesta missão)

`propostas.contrato_id` (relation real para `contratos`) é exposto deliberadamente por
`consultarProposta` (campo `contratoId` no resumo) — o ponto de encadeamento para uma futura cadeia
ICRM→ICON→IDOC (ex.: "mostre a proposta e o contrato associado"). Nenhuma cadeia foi implementada
nesta missão (enunciado: "implementar somente o mecanismo necessário para a integração futura; não
criar workflow comercial completo").
