// permissionModel.js — Missao 005 (Agent OS Foundation).
//
// Mesmo padrao ja em producao em `apps/web/src/lib/permissions.js` ("Fonte
// unica de verdade para autorizacao... PERMISSIONS[role][module] -> array de
// ACTIONS permitidas"), aplicado a agentes em vez de papeis humanos:
// ESCOPO[collection] -> array de ACOES permitidas. Nao reimplementa RBAC
// humano, nao o substitui — e um segundo eixo (agente x collection), tao
// explicito quanto o primeiro (papel humano x modulo).
//
// Fonte de verdade real de acesso continua sendo as API Rules do PocketBase
// (banco) — este modulo e um espelho de ENFORCEMENT no lado do codigo
// (fecha o gap G-11 registrado em docs/ai/GAPS-DEPENDENCIES-RISKS.md §6:
// "Policy/Permission Layer nao existe como componente separado"). Um escopo
// aqui mais permissivo do que a API Rule real nunca concede acesso real (a
// API Rule do banco ainda barra) — mas um escopo aqui mais restritivo barra
// ANTES da chamada de rede, o que e o ganho real deste modulo.

export const ACOES = Object.freeze({
  READ: 'read',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
});

const SEM_ACOES = Object.freeze([]);

/**
 * Constroi um escopo imutavel a partir de um objeto simples
 * `{ [collection]: ['read', 'create', ...] }`. Congela tanto o objeto
 * quanto cada array de acoes — um escopo, uma vez definido, nunca muda por
 * mutacao acidental de referencia.
 */
export function definirEscopo(mapa) {
  const escopo = {};
  for (const [colecao, acoes] of Object.entries(mapa || {})) {
    for (const acao of acoes) {
      if (!Object.values(ACOES).includes(acao)) {
        throw new Error(`permissionModel.definirEscopo: acao invalida '${acao}' em '${colecao}'`);
      }
    }
    escopo[colecao] = Object.freeze([...acoes]);
  }
  return Object.freeze(escopo);
}

/** true/false — nunca lanca, uso em condicionais simples. */
export function podeAgente(escopo, colecao, acao) {
  const permitidas = (escopo && escopo[colecao]) || SEM_ACOES;
  return permitidas.includes(acao);
}

/** Mesma checagem, mas lanca com mensagem explicita — uso em pontos que
 *  devem ser fail-closed (ex.: `clientGuard.js`). */
export function exigirPermissao(escopo, colecao, acao) {
  if (!podeAgente(escopo, colecao, acao)) {
    throw new PermissaoNegadaError(colecao, acao);
  }
}

export class PermissaoNegadaError extends Error {
  constructor(colecao, acao) {
    super(`Acesso negado: acao '${acao}' na collection '${colecao}' fora do escopo permitido`);
    this.name = 'PermissaoNegadaError';
    this.colecao = colecao;
    this.acao = acao;
  }
}
