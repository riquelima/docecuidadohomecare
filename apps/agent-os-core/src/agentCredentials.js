// agentCredentials.js — Missao 016 (Agent Identity Foundation), secao 4
// (TECHNICAL ACCOUNTS).
//
// Catalogo DECLARATIVO de contas tecnicas por agente. Guarda SOMENTE o
// NOME das variaveis de ambiente esperadas (`techEmailVar`/
// `techPasswordVar`) — NUNCA o valor. Nao e um cofre de segredos, nao
// substitui `agentes_tecnicos` (PocketBase, fonte de verdade real) nem o
// carregamento real de ambiente (`env.js`/`pocketbaseClientOverride.js::
// criarClienteAgente`, que continuam sendo os UNICOS pontos que de fato
// leem `process.env` para autenticar) — e um indice central para permitir
// AUDITAR cobertura ("este agente tem conta tecnica provisionada?") sem
// nunca ler/expor o valor.
//
// Por que nao mais que isso nesta missao: o enunciado pede um "mecanismo
// generico de provisionamento/rotacao/revogacao" mas tambem pede
// explicitamente para NAO proliferar infraestrutura paralela e para NAO
// alterar o comportamento funcional de IOPS Shadow/IESC Shadow/ICON LOW.
// Um cofre de segredos real (Vault/AWS Secrets Manager/etc.) e uma
// decisao de arquitetura maior, fora do escopo desta missao — registrada
// como pendencia em docs/ai/AGENT-CREDENTIALS.md, nao implementada aqui.
//
// Revogacao/kill switch: JA existe e e generico — `agentes_tecnicos.ativo`
// (banco) + `agentRegistry.definirAtivo` (memoria), sincronizados por
// `sincronizarAtivo` de cada fundacao (`agentFoundationFactory.js`).
// Revogar acesso de uma conta tecnica e desativar `ativo` no registro
// `agentes_tecnicos` correspondente — nenhum mecanismo novo e necessario
// para isso.

const catalogo = new Map();

/**
 * Registra (ou atualiza) a referencia de variaveis de ambiente da conta
 * tecnica de um agente. Idempotente por design — nao lanca em
 * re-registro (isto NAO e uma identidade imutavel como `agentRegistry`;
 * e so um indice descritivo, seguro de recriar a cada bootstrap).
 */
export function registrarContaTecnica(agentId, { techEmailVar, techPasswordVar } = {}) {
  if (!agentId) {
    throw new Error('agentCredentials.registrarContaTecnica: agentId obrigatorio');
  }
  if (!techEmailVar || !techPasswordVar) {
    throw new Error(`agentCredentials.registrarContaTecnica: '${agentId}' exige techEmailVar e techPasswordVar`);
  }
  catalogo.set(agentId, Object.freeze({ agentId, techEmailVar, techPasswordVar }));
  return catalogo.get(agentId);
}

export function obterContaTecnica(agentId) {
  return catalogo.get(agentId) || null;
}

export function listarContasTecnicas() {
  return Array.from(catalogo.values());
}

/**
 * Verifica SOMENTE presenca (boolean) das variaveis de ambiente da conta
 * tecnica de um agente — NUNCA le nem retorna o valor. Uso: auditoria/
 * documentacao de estado ("configurada" x "ausente"), nunca autorizacao
 * (autorizacao continua sendo responsabilidade exclusiva de
 * `env.js`/`criarClienteAgente`, que falham fechado se a variavel real
 * estiver ausente).
 */
export function statusContaTecnica(agentId, envSource = process.env) {
  const conta = catalogo.get(agentId);
  if (!conta) {
    return Object.freeze({ agentId, registrada: false, emailConfigurado: false, passwordConfigurado: false });
  }
  return Object.freeze({
    agentId,
    registrada: true,
    emailConfigurado: Boolean(envSource[conta.techEmailVar]),
    passwordConfigurado: Boolean(envSource[conta.techPasswordVar]),
  });
}

/** Uso exclusivo de teste — limpa todo o catalogo em memoria. */
export function _resetContasParaTeste() {
  catalogo.clear();
}
