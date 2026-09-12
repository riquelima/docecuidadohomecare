// icrmIndex.js — Missao 019. Bootstrap do agente ICRM — mesma estrutura de
// `iconIndex.js` (Missao 015/017)/`ipadIndex.js` (Missao 018): autentica a
// conta tecnica PROPRIA do agente (Missao 017/019, secao 3 — Network
// Identity), registra no Agent Registry, prepara o kill switch, e
// registra o cliente de rede proprio (`networkIdentityRegistry.js`) —
// nunca reutiliza a identidade de rede de IOPS/IESC/ICON/IPAD/IWA
// (enunciado, secao 3).
//
// DIFERENCA DELIBERADA em relacao a IOPS/IESC: ICRM nao e um worker de
// fila/polling — e um agente de CONSULTA, sempre invocado de forma
// SINCRONA pela ISA (`isaOrchestration.js::invocarAgentes`), nunca por um
// loop proprio. Mesmo padrao de `iconIndex.js`/`ipadIndex.js` — nao chama
// `iniciarLoop`.
//
// PENDENTE (enunciado, secao 3 — "se o provisionamento real nao puder ser
// feito nesta missao, separar claramente: mecanismo implementado de
// provisionamento operacional pendente"; mesmo padrao ja documentado para
// ICON/IPAD em `AGENT-CREDENTIALS.md`/PD-45/PD-47): nenhuma conta tecnica
// real (`AGENT_ICRM_TECH_EMAIL`/`AGENT_ICRM_TECH_PASSWORD` em
// `agentes_tecnicos`) foi provisionada nesta missao — este bootstrap nunca
// foi exercitado contra um PocketBase real. Os testes desta missao chamam
// `registrarICRM()`/`registrarToolsIcrm()` diretamente com Services FAKE,
// nunca importam este arquivo.
import { criarClienteAgente } from './pocketbaseClientOverride.js';
import { registrarICRM, sincronizarAtivo, protegerClienteIcrm, ICRM_AGENT_ID } from './icrmFoundation.js';
import { registrarToolsIcrm } from './icrmTools.js';
import { registrarClienteDeRede } from './networkIdentityRegistry.js';

const { pb, ensureAuthenticated } = criarClienteAgente({
  techEmailVar: 'AGENT_ICRM_TECH_EMAIL',
  techPasswordVar: 'AGENT_ICRM_TECH_PASSWORD',
});

registrarICRM();
// Missao 019 (Network Identity, secao 3): registra o cliente PROPRIO do
// ICRM — nunca a identidade de rede de outro agente. Sem este registro,
// qualquer Service que o ICRM chame atraves do alias `@/lib/
// pocketbaseClient` ainda assim receberia DENY (`NetworkIdentityError`) em
// vez de silenciosamente usar a identidade de outro agente, caso um
// Service futuro do dominio CRM venha a usar o alias (hoje, os 4 Services
// abaixo sao chamados via import dinamico direto, mesmo padrao de
// `iconIndex.js`/`ipadIndex.js`).
registrarClienteDeRede(ICRM_AGENT_ID, { pb, ensureAuthenticated });
const pbProtegido = protegerClienteIcrm(pb);

/**
 * Le o cadastro real da conta tecnica (`agentes_tecnicos.ativo`) e
 * sincroniza o kill switch em memoria — mesmo padrao de
 * `iconIndex.js::isAtivo`/`ipadIndex.js::isAtivo`.
 */
export async function isAtivo() {
  try {
    await ensureAuthenticated();
    await pbProtegido.collection('agentes_tecnicos').authRefresh();
  } catch {
    // rede/etc - nao trata como desativado, so segue com o ultimo estado conhecido.
  }
  const ativoNoBanco = pb.authStore.record?.ativo !== false;
  sincronizarAtivo(ativoNoBanco);
  return ativoNoBanco;
}

/**
 * Wire das tools reais — Services reutilizados SEM DUPLICACAO
 * (`apps/web/src/services/leadService.js`/`estudoComercialService.js`/
 * `proposalsService.js`/`timelineService.js`, resolvidos via o mesmo
 * alias `@/` ja usado por ICON/IPAD desde a Missao 004 — `aliasLoader.mjs`,
 * nenhuma linha alterada). Import dinamico (mesmo padrao de
 * `iconIndex.js::iniciarToolsIcon`/`ipadIndex.js::iniciarToolsIpad`) —
 * nunca top-level await, para que testes que nunca chamam esta funcao nao
 * paguem o custo/risco de uma rede indisponivel.
 *
 * `leadService.js`/`estudoComercialService.js`/`timelineService.js`
 * exportam funcoes nomeadas no topo do modulo (`buscarPorId`, `listar`,
 * `listarPorEntidade`, ...) — o proprio namespace do import e injetado
 * diretamente, mesmo padrao ja usado por `ipadIndex.js` para
 * `pacientesService`/`documentoVinculosService`. `proposalsService.js`
 * exporta o namespace `propostas` explicitamente — usado aqui, nunca o
 * modulo inteiro (que tambem contem `propostaItens`, fora do escopo desta
 * missao).
 */
export async function iniciarToolsIcrm() {
  const leadService = await import('@/services/leadService.js');
  const estudoComercialService = await import('@/services/estudoComercialService.js');
  const { propostas } = await import('@/services/proposalsService.js');
  const timelineService = await import('@/services/timelineService.js');
  registrarToolsIcrm(ICRM_AGENT_ID, {
    leads: leadService,
    estudosComerciais: estudoComercialService,
    propostas,
    timeline: timelineService,
  });
}

export { ICRM_AGENT_ID };
