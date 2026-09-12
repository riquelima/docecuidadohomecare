// icrmScope.js — Missao 019 (ICRM Foundation).
//
// Escopo de permissao do ICRM, expresso via `agent-os-core/permissionModel`
// — mesmo padrao de `iopsScope.js`/`iescScope.js`/`iconScope.js`/
// `ipadScope.js`: espelho deliberado das API Rules reais do banco, como
// segunda camada de enforcement no lado do codigo (a fonte de verdade
// continua sendo o banco).
//
// LEAST PRIVILEGE (enunciado, secoes 5/10): somente LEITURA, somente nas
// collections do dominio Comercial (Leads/Estudo Comercial/Propostas)
// confirmadas por leitura direta das migrations (DISCOVERY da Missao 019):
//   - `leads`              (migration 036 — cadastro do lead + timeline)
//   - `lead_followups`     (migration usada por `leadService.js::COL_FUP`
//                           — follow-ups do lead, leitura para
//                           `consultarHistoricoComercial`)
//   - `estudos_comerciais` (migration 034 — versoes de estudo comercial)
//   - `propostas`          (migration 007, expandida nas migrations
//                           035/046/052/054)
//   - `timeline_events`    (Service generico ja usado pelo IPAD —
//                           `timelineService.js::COL` — eventos de
//                           timeline por entidade, aqui restrito pelo
//                           proprio Service a `entidade_colecao` in
//                           ('leads', 'estudos_comerciais', 'propostas'))
//
// DELIBERADAMENTE AUSENTES (nao no escopo do ICRM):
//   - `clientes`/`contratos`/`contrato_aditivos`/etc. — dominio do ICON
//     (`iconScope.js`)/futuro dominio de Clientes. ICRM nunca le
//     `clientes` diretamente nesta fundacao (enunciado, secao 12 — "nao
//     alterar cliente"; e, por extensao de least privilege, nem ler).
//     Quando uma cadeia futura precisar de contrato associado a uma
//     proposta (enunciado secao 7 — ICRM->ICON->IDOC), o mecanismo e
//     `executarAcaoDeAgente` invocando o ICON com a IDENTIDADE PROPRIA do
//     ICON — nunca o ICRM lendo `contratos` com a propria identidade.
//   - `leads_catalogos` — catalogo de valores validos (origem/status/
//     temperatura) usado pelo `leadEngine`/`leadService` para VALIDAR
//     escrita; as tools do ICRM apenas leem o valor ja persistido em
//     `leads.status` (texto), nunca precisam consultar o catalogo para
//     um resumo de leitura.
//   - `proposta_itens` — itens de linha de uma proposta (Service
//     `proposalsService.js::propostaItens`); nenhuma das 6 tools desta
//     missao expõe itens de proposta (least privilege — nao inventado
//     porque nao ha responsabilidade do enunciado que exija o detalhe de
//     item, apenas o resumo/estado da proposta).
import { definirEscopo } from 'agent-os-core';

// Missao 041, Frente B (Primeira Escrita Governada) — PRIMEIRA mudanca de
// escopo desde a fundacao do ICRM (Missao 019): `leads` ganha 'update',
// exclusivamente para `icrmAgent.js::atualizarObservacoesLead` (SOMENTE o
// campo `observacoes`, via `leadService.js::atualizarLead` real — nenhuma
// escrita direta ao PocketBase). Least privilege mantido: nenhuma outra
// collection do ICRM ganhou escrita nesta frente, e `atualizarObservacoesLead`
// so passou a ser alcancavel pelo roteamento generico de conversa na Missao
// 045 (Frente A) — ver `icrmTools.js`.
// Decisao registrada em docs/ai/ISA-GOVERNED-WRITE.md e DECISIONS.md.
//
// Missao 045, Frente F (ISA Conversational Write Enablement — icrmScope
// <-> PocketBase Alignment): `timeline_events` ganha 'create', fechando a
// inconsistencia registrada em DECISIONS.md §122 ("Nota de consistencia,
// nao corrigida nesta migration"). NAO e uma AMPLIACAO de autorizacao real
// — a migration 253 (`1787701900_253_agent_icrm_write_rule_timeline_events.js`)
// ja tinha side aprovada e implementada desde a Missao 043; o que faltava
// era este espelho de codigo acompanhar o banco. Verificado por leitura
// DIRETA do PocketBase real (SQLite, `_migrations`/`_collections`) nesta
// missao: migration 253 esta aplicada (`_migrations.applied` preenchido) e
// `timeline_events.createRule` ja contem `@request.auth.is_agente_icrm =
// true` em producao — este arquivo estava, ate agora, DESATUALIZADO em
// relacao ao banco (o inverso do gap que motivou a migration 252, onde o
// codigo estava a frente do banco). `list`/`view` (mapeados para 'read')
// e `update`/`delete` de `timeline_events` permanecem exatamente como
// estavam (`updateRule`/`deleteRule` continuam `null` no banco real,
// confirmado na mesma leitura) — nenhuma outra collection/acao do ICRM foi
// tocada. `leadService.js`/`timelineService.js` continuam usando seu
// proprio cliente PocketBase (nao o protegido por este escopo — mesmo
// achado ja registrado em ISA-GOVERNED-WRITE.md/D-325), entao esta
// correcao nao muda nenhum comportamento de runtime hoje — e uma correcao
// de EXATIDAO do espelho de codigo, nao uma nova permissao efetiva.
export const ICRM_ESCOPO = definirEscopo({
  leads: ['read', 'update'],
  lead_followups: ['read'],
  estudos_comerciais: ['read'],
  propostas: ['read'],
  timeline_events: ['read', 'create'],
});
