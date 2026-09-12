// agentFoundationFactory.js — Missao 016 (Agent Identity Foundation).
// Estendida na Missao 017 (Network Identity + IWA Factory Migration,
// secao 6) para acomodar o IWA sem mudar nada do comportamento de
// IOPS/IESC/ICON.
//
// DISCOVERY (Missao 016, secao 1): `iopsFoundation.js` (Missao 005),
// `iescFoundation.js` (Missao 006) e `iconFoundation.js` (Missao 015) sao
// estruturalmente IDENTICOS — cada um so troca 6 valores (agentId, nome,
// dominio, actorId, escopo, versao) e a acao padrao de
// `autorizarExecucao*`. Esta fabrica extrai esse wiring comum uma unica
// vez, SEM mudar nenhum comportamento observavel dos tres agentes: cada
// `{agent}Foundation.js` continua exportando as MESMAS funcoes com os
// MESMOS nomes/assinaturas de sempre (`registrarIOPS`, `autorizarExecucaoIops()`
// sem parametro, `autorizarExecucaoIcon(acao = 'consultar_contrato')` com
// parametro opcional, etc.) — apenas delegando internamente para o que
// esta fabrica produz. Nenhum teste existente de IOPS/IESC/ICON precisa
// mudar (ver docs/ai/AGENT-IDENTITY-FOUNDATION.md).
//
// GENERALIZACAO DO AGENT REGISTRY (secao 7 do enunciado): note que
// `agentRegistry.js` (Missao 005) JA e completamente generico — aceita
// qualquer `descriptor` valido, sem nenhum `if (id === 'IOPS')` ou
// equivalente. A duplicacao que precisava ser eliminada nao estava no
// Registry em si, e sim no WIRING repetido em cada `{agent}Foundation.js`
// — e essa e exatamente a duplicacao que esta fabrica remove.
//
// NAO adiciona nenhuma capacidade nova de autonomia: `autorizarExecucao`
// so pode classificar a acao no MESMO nivel fixo (`autonomiaAtual`)
// definido no momento em que a fundacao foi criada — exatamente como cada
// `autorizarExecucao{Agente}()` original fazia com `NIVEIS_AUTONOMIA.LOW`
// hardcoded.
//
// MISSAO 017 — DUAS EXTENSOES ADITIVAS (DISCOVERY: `iwaFoundation.js`,
// Missao 013, e estruturalmente parecido mas NAO identico a IOPS/IESC/
// ICON — nunca teve escopo de dominio nem cliente PocketBase proprio, e
// tem um campo `parent` que os outros tres nao tem):
//   1. `escopo` agora e OPCIONAL. Quando ausente, o objeto retornado NAO
//      inclui a chave `protegerCliente` (em vez de expor uma funcao que
//      lancaria) — reproduz exatamente o arquivo original do IWA, que
//      nunca exportava nada parecido com `protegerCliente`. IOPS/IESC/
//      ICON sempre passam `escopo`, entao para eles nada muda: a mesma
//      funcao `protegerCliente` continua sendo exposta, com o mesmo
//      comportamento.
//   2. `parent` (opcional) e repassado para o descriptor do Agent
//      Registry SOMENTE quando informado — mesmo mecanismo aditivo/spread
//      que `agentRegistry.js` ja aceita desde a Missao 005 (usado por
//      `isaFoundation.js::registrarISA` com `parent: 'IRMA'`). IOPS/IESC/
//      ICON nunca passam `parent`, entao o descriptor deles fica byte a
//      byte igual a antes desta missao.
import { registrarAgente, obterAgente, definirAtivo, NIVEIS_AUTONOMIA, CAMADAS_AGENTE } from './agentRegistry.js';
import { protegerCliente } from './clientGuard.js';
import { autorizarExecucaoAutomatica } from './policyLayer.js';

/**
 * Cria a fundacao (Registry/Kill-switch/Permission/Policy) de UM agente de
 * dominio (ou especialista, ex.: IWA — Missao 017). Retorna as funcoes
 * prontas para serem re-exportadas por `{agent}Foundation.js` com o nome
 * especifico daquele agente.
 *
 * @param {object} config
 * @param {string} config.agentId - id unico no Agent Registry (ex.: 'IOPS').
 * @param {string} config.nome - nome legivel (ex.: 'Intelligence Contratual').
 * @param {string} config.dominio - descricao do dominio de negocio.
 * @param {string} config.actorId - actorId real do agente (de `{agent}Agent.js`).
 * @param {object} [config.escopo] - resultado de `definirEscopo(...)`
 *   (permissionModel.js). OPCIONAL desde a Missao 017 — quando ausente,
 *   o agente nao tem cliente PocketBase proprio (ex.: IWA) e o objeto
 *   retornado nao expoe `protegerCliente`.
 * @param {string} config.versao - texto livre de proveniencia/missao.
 * @param {string} [config.camada] - default CAMADAS_AGENTE.DOMINIO.
 * @param {string} [config.autonomiaAtual] - default NIVEIS_AUTONOMIA.LOW.
 * @param {string} [config.autonomiaMaxima] - default NIVEIS_AUTONOMIA.LOW.
 * @param {string} [config.papelRbac] - default 'agente_sistema'.
 * @param {string} [config.parent] - metadado livre (Missao 017) — repassado
 *   ao Agent Registry somente quando informado (ex.: IWA -> 'ISA').
 * @param {string} [config.acaoPadrao] - acao usada quando `autorizarExecucao()`
 *   e chamada sem argumento (reproduz o hardcode original de IOPS/IESC/IWA).
 * @param {(erro: Error) => void} [config.onNegado] - hook opcional para
 *   `protegerCliente` (default: console.error com o mesmo formato usado
 *   por IOPS/IESC/ICON: `[<agentId minusculo>][policy] acesso negado: ...`).
 */
export function criarFundacaoAgente(config) {
  const {
    agentId, nome, dominio, actorId, escopo, versao, parent,
    camada = CAMADAS_AGENTE.DOMINIO,
    autonomiaAtual = NIVEIS_AUTONOMIA.LOW,
    autonomiaMaxima = NIVEIS_AUTONOMIA.LOW,
    papelRbac = 'agente_sistema',
    acaoPadrao,
    onNegado,
  } = config || {};

  // Missao 017: `escopo` saiu desta lista — agora e opcional (ver
  // comentario de topo). Todos os demais campos continuam obrigatorios,
  // exatamente como na Missao 016.
  const camposObrigatorios = { agentId, nome, dominio, actorId, versao, acaoPadrao };
  for (const [campo, valor] of Object.entries(camposObrigatorios)) {
    if (valor === undefined || valor === null) {
      throw new Error(`agentFoundationFactory.criarFundacaoAgente: campo obrigatorio ausente: '${campo}'`);
    }
  }

  const temEscopo = escopo !== undefined && escopo !== null;

  function registrar() {
    const existente = obterAgente(agentId);
    if (existente) return existente;
    const descriptor = {
      id: agentId,
      nome,
      camada,
      dominio,
      autonomiaAtual,
      autonomiaMaxima,
      ativo: true,
      actorId,
      papelRbac,
      versao,
    };
    // Ordem de insercao preservada (escopo antes de papelRbac/versao) para
    // IOPS/IESC/ICON — mesma forma de objeto que `registrarAgente` recebia
    // antes da Missao 017 quando `escopo` era sempre passado.
    if (temEscopo) descriptor.escopo = escopo;
    if (parent !== undefined && parent !== null) descriptor.parent = parent;
    return registrarAgente(descriptor);
  }

  function sincronizarAtivo(ativoNoBanco) {
    return definirAtivo(agentId, ativoNoBanco !== false);
  }

  function protegerClienteDoAgente(pbBase) {
    return protegerCliente(pbBase, escopo, {
      onNegado: onNegado || ((erro) => console.error(`[${agentId.toLowerCase()}][policy] acesso negado:`, erro.message)),
    });
  }

  function autorizarExecucao(acao = acaoPadrao) {
    return autorizarExecucaoAutomatica({
      agentId,
      acao,
      nivelAcao: autonomiaAtual,
    });
  }

  const fundacao = {
    agentId,
    registrar,
    sincronizarAtivo,
    autorizarExecucao,
  };
  // Missao 017: `protegerCliente` so existe quando o agente tem escopo de
  // dominio (cliente PocketBase proprio). Sem isso, a chave nem aparece no
  // objeto — reproduz exatamente `iwaFoundation.js` (Missao 013), que
  // nunca exportou nada parecido.
  if (temEscopo) fundacao.protegerCliente = protegerClienteDoAgente;

  return Object.freeze(fundacao);
}
