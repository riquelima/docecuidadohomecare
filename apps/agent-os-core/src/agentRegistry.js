// agentRegistry.js — Missao 005 (Agent OS Foundation).
//
// Registro declarativo de agentes, no MESMO padrao ja usado pelo projeto para
// catalogos centrais (`workflowEngine/workflowRegistry.js`: "Nenhum workflow
// pode ser hardcoded — toda orquestracao comeca aqui"). Aqui: nenhum agente
// existe para o resto do sistema sem antes ser registrado aqui.
//
// Escopo deliberado desta v0 (DECISIONS.md, Missao 005): registro EM CODIGO,
// em memoria de processo — nao uma collection do PocketBase. Mesma
// recomendacao ja registrada em `docs/ai/AGENT-OS-ARCHITECTURE.md` §2 (Missao
// 003): comecar simples, so promover para uma collection quando a Agent
// Factory (IRMA) precisar registrar/pausar agentes em tempo real sem deploy —
// nao necessario enquanto houver 1 agente real (IOPS) rodando em shadow.
//
// Fail-closed por desenho: nenhuma funcao daqui "cria" autonomia ou acesso —
// apenas registra o que outro codigo (o bootstrap do proprio agente) declara
// explicitamente. `policyLayer.js` consulta este registro para autorizar
// (ou negar) cada execucao; um agente nao registrado nunca e autorizado.

export const NIVEIS_AUTONOMIA = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
});

export const ORDEM_AUTONOMIA = Object.freeze([
  NIVEIS_AUTONOMIA.LOW,
  NIVEIS_AUTONOMIA.MEDIUM,
  NIVEIS_AUTONOMIA.HIGH,
  NIVEIS_AUTONOMIA.CRITICAL,
]);

export const CAMADAS_AGENTE = Object.freeze({
  MASTER: 'master',       // IRMA
  MAE_OPERACIONAL: 'mae_operacional', // ISA
  DOMINIO: 'dominio',     // IOPS, IFIN, ICRM, ...
  ESPECIALISTA: 'especialista', // IWA, ICOB, ...
});

const CAMPOS_OBRIGATORIOS = Object.freeze([
  'id', 'nome', 'camada', 'dominio', 'autonomiaAtual', 'autonomiaMaxima', 'ativo',
]);

// Map interno — nunca exportado diretamente (fail-closed: so acessivel pelas
// funcoes abaixo, que aplicam validacao).
const registro = new Map();

function validarNivel(nivel, campo) {
  if (!ORDEM_AUTONOMIA.includes(nivel)) {
    throw new Error(`agentRegistry: '${campo}' invalido ('${nivel}') — use um de ${ORDEM_AUTONOMIA.join(', ')}`);
  }
}

/**
 * Registra um agente. Lanca erro (fail-closed) se: campo obrigatorio
 * ausente, id ja registrado, ou autonomiaAtual > autonomiaMaxima (nenhum
 * agente pode nascer ja acima do teto que o proprio bootstrap declarou).
 */
export function registrarAgente(descriptor) {
  for (const campo of CAMPOS_OBRIGATORIOS) {
    if (descriptor[campo] === undefined || descriptor[campo] === null) {
      throw new Error(`agentRegistry.registrarAgente: campo obrigatorio ausente: '${campo}'`);
    }
  }
  if (registro.has(descriptor.id)) {
    throw new Error(`agentRegistry.registrarAgente: agente '${descriptor.id}' ja registrado`);
  }
  validarNivel(descriptor.autonomiaAtual, 'autonomiaAtual');
  validarNivel(descriptor.autonomiaMaxima, 'autonomiaMaxima');
  if (ORDEM_AUTONOMIA.indexOf(descriptor.autonomiaAtual) > ORDEM_AUTONOMIA.indexOf(descriptor.autonomiaMaxima)) {
    throw new Error(
      `agentRegistry.registrarAgente: '${descriptor.id}' — autonomiaAtual (${descriptor.autonomiaAtual}) ` +
      `nao pode exceder autonomiaMaxima (${descriptor.autonomiaMaxima})`
    );
  }
  const congelado = Object.freeze({ ...descriptor, registradoEm: new Date().toISOString() });
  registro.set(descriptor.id, congelado);
  return congelado;
}

export function obterAgente(id) {
  return registro.get(id) || null;
}

export function listarAgentes() {
  return Array.from(registro.values());
}

/**
 * Ativa/desativa um agente (kill switch em memoria de processo).
 *
 * IMPORTANTE (ver docs/ai/AGENT-GOVERNANCE.md): esta flag NAO substitui o
 * kill switch persistido em banco (`agentes_tecnicos.ativo`, Missao 004) —
 * e um segundo nivel, local a este processo, que se perde num restart. O
 * padrao de uso esperado e que o proprio agente sincronize esta flag a
 * partir do valor real do banco a cada ciclo (ex.: `index.js::isAtivo()`
 * do IOPS ja faz isso), nunca que esta flag seja a unica fonte de verdade.
 */
export function definirAtivo(id, ativo) {
  const agente = registro.get(id);
  if (!agente) {
    throw new Error(`agentRegistry.definirAtivo: agente '${id}' nao registrado`);
  }
  const atualizado = Object.freeze({ ...agente, ativo: Boolean(ativo) });
  registro.set(id, atualizado);
  return atualizado;
}

/** Uso exclusivo de teste — limpa todo o registro em memoria. */
export function _resetParaTeste() {
  registro.clear();
}
