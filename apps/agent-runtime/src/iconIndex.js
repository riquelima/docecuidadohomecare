// iconIndex.js — Missao 015. Bootstrap do agente ICON — mesma estrutura de
// `iescIndex.js` (Missao 006): autentica a conta tecnica propria do
// agente, registra no Agent Registry, prepara o kill switch, e wire as
// tools reais no Tool Registry.
//
// DIFERENCA DELIBERADA em relacao a IOPS/IESC: ICON nao e um worker de
// fila/polling — e um agente de CONSULTA, sempre invocado de forma
// SINCRONA pela ISA (`isaOrchestration.js::invocarAgentes` ->
// `executarAcaoDeAgente`), nunca por um loop proprio. Por isso este
// bootstrap nao chama `iniciarLoop` — expõe apenas `isAtivo()` (para um
// health-check externo opcional) e garante que o kill switch em memoria
// (Agent Registry) e sincronizado uma vez na inicializacao. O Policy Layer
// (`autorizarExecucaoAutomatica`, chamado A CADA invocacao real via
// `executarAcaoDeAgente`) e o que de fato impede execucao quando o agente
// esta inativo — nao depende de nenhum loop rodando.
//
// PENDENTE (docs/ai/DECISIONS.md, docs/ai/WHATSAPP-PRODUCTION-READINESS.md
// §2 tem o mesmo padrao para o IWA): nenhuma conta tecnica real
// (`AGENT_ICON_TECH_EMAIL`/`AGENT_ICON_TECH_PASSWORD` em
// `agentes_tecnicos`) foi provisionada nesta missao — este bootstrap nunca
// foi exercitado contra um PocketBase real. Os testes desta missao chamam
// `registrarICON()`/`registrarToolsIcon()` diretamente com Services FAKE,
// nunca importam este arquivo.
import { criarClienteAgente } from './pocketbaseClientOverride.js';
import { registrarICON, sincronizarAtivo, protegerClienteIcon, ICON_AGENT_ID } from './iconFoundation.js';
import { registrarToolsIcon } from './iconTools.js';
import { registrarClienteDeRede } from './networkIdentityRegistry.js';

const { pb, ensureAuthenticated } = criarClienteAgente({
  techEmailVar: 'AGENT_ICON_TECH_EMAIL',
  techPasswordVar: 'AGENT_ICON_TECH_PASSWORD',
});

registrarICON();
// Missao 017 (Network Identity): registra o cliente PROPRIO do ICON (ja
// construido acima via `criarClienteAgente` desde a Missao 015 - nenhum
// cliente novo) sob o agentId 'ICON'. Antes desta missao,
// `contratosService.js`/`contratoDocumentoService.js` (chamados via
// `salutisAgentAdapter.js::executarAcaoDeAgente`) SEMPRE usavam a conta
// tecnica do IOPS - a causa raiz exata de PD-39 (Missao 015). O
// dispatcher generico (`networkIdentityClient.js`) corrige isso sem
// tocar em `iconAgent.js`/`isaOrchestration.js`.
registrarClienteDeRede(ICON_AGENT_ID, { pb, ensureAuthenticated });
const pbProtegido = protegerClienteIcon(pb);

/**
 * Le o cadastro real da conta tecnica (`agentes_tecnicos.ativo`) e
 * sincroniza o kill switch em memoria — mesmo padrao de
 * `iescIndex.js::isAtivo`. Chamador (health-check/cron externo) decide a
 * frequencia; nenhuma tool do ICON depende deste retorno para SER
 * protegida (isso e sempre o Policy Layer, a cada chamada real).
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
 * (`apps/web/src/services/contratosService.js`/`contratoDocumentoService.js`,
 * resolvidos via o mesmo alias `@/` que ja permite `coverageEngine`/
 * `escalaEngine` rodarem fora do navegador desde a Missao 004 —
 * `aliasLoader.mjs`, nenhuma linha alterada). Import dinamico (mesmo
 * padrao de `iescIndex.js`/`index.js` para o coverageEngine) — nunca
 * top-level await, para que testes que nunca chamam esta funcao nao
 * paguem o custo/risco de uma rede indisponivel.
 */
export async function iniciarToolsIcon() {
  const { contratos } = await import('@/services/contratosService.js');
  const contratoDocumento = await import('@/services/contratoDocumentoService.js');
  registrarToolsIcon(ICON_AGENT_ID, { contratos, contratoDocumento });
}

export { ICON_AGENT_ID };
