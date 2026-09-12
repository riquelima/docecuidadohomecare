// ipadIndex.js — Missao 018. Bootstrap do agente IPAD — mesma estrutura de
// `iconIndex.js` (Missao 015/017): autentica a conta tecnica PROPRIA do
// agente (Missao 018, secao 3 — Network Identity), registra no Agent
// Registry, prepara o kill switch, e registra o cliente de rede proprio
// (Missao 017, `networkIdentityRegistry.js`) — nunca reutiliza a
// identidade de rede de IOPS/IESC/ICON/IWA.
//
// DIFERENCA DELIBERADA em relacao a IOPS/IESC: IPAD nao e um worker de
// fila/polling — e um agente de CONSULTA, sempre invocado de forma
// SINCRONA pela ISA (`isaOrchestration.js::invocarAgentes` ou
// `isaPatientScaleFlow.js::consultarSituacaoPacienteEEscala`, Missao 018),
// nunca por um loop proprio. Mesmo padrao de `iconIndex.js` — nao chama
// `iniciarLoop`.
//
// PENDENTE (enunciado, secao 3 — "separar mecanismo implementado de
// provisionamento operacional pendente"; mesmo padrao ja documentado para
// o ICON em `AGENT-CREDENTIALS.md`/PD-45): nenhuma conta tecnica real
// (`AGENT_IPAD_TECH_EMAIL`/`AGENT_IPAD_TECH_PASSWORD` em
// `agentes_tecnicos`) foi provisionada nesta missao — este bootstrap nunca
// foi exercitado contra um PocketBase real. Os testes desta missao chamam
// `registrarIPAD()`/`registrarToolsIpad()` diretamente com Services FAKE,
// nunca importam este arquivo.
import { criarClienteAgente } from './pocketbaseClientOverride.js';
import { registrarIPAD, sincronizarAtivo, protegerClienteIpad, IPAD_AGENT_ID } from './ipadFoundation.js';
import { registrarToolsIpad } from './ipadTools.js';
import { registrarClienteDeRede } from './networkIdentityRegistry.js';

const { pb, ensureAuthenticated } = criarClienteAgente({
  techEmailVar: 'AGENT_IPAD_TECH_EMAIL',
  techPasswordVar: 'AGENT_IPAD_TECH_PASSWORD',
});

registrarIPAD();
// Missao 017/018 (Network Identity): registra o cliente PROPRIO do IPAD —
// nunca a identidade de rede de outro agente. Sem este registro, qualquer
// Service que o IPAD chame atraves do alias `@/lib/pocketbaseClient`
// (nenhum, hoje — `pacientesService.js`/`documentoVinculosService.js` sao
// chamados via import dinamico direto abaixo, nao atraves do alias) ainda
// assim receberia DENY (`NetworkIdentityError`) em vez de silenciosamente
// usar a identidade de outro agente, caso um Service futuro do dominio de
// Pacientes venha a usar o alias.
registrarClienteDeRede(IPAD_AGENT_ID, { pb, ensureAuthenticated });
const pbProtegido = protegerClienteIpad(pb);

/**
 * Le o cadastro real da conta tecnica (`agentes_tecnicos.ativo`) e
 * sincroniza o kill switch em memoria — mesmo padrao de
 * `iconIndex.js::isAtivo`.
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
 * (`apps/web/src/services/pacientesService.js`/`documentoVinculosService.js`,
 * resolvidos via o mesmo alias `@/` ja usado por coverageEngine/
 * escalaEngine/ICON desde a Missao 004). Import dinamico (mesmo padrao de
 * `iconIndex.js::iniciarToolsIcon`) — nunca top-level await.
 */
export async function iniciarToolsIpad() {
  const pacientesService = await import('@/services/pacientesService.js');
  const documentoVinculosService = await import('@/services/documentoVinculosService.js');
  registrarToolsIpad(IPAD_AGENT_ID, { pacientes: pacientesService, documentoVinculos: documentoVinculosService });
}

export { IPAD_AGENT_ID };
