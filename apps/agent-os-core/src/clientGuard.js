// clientGuard.js — Missao 005 (Agent OS Foundation).
//
// Proxy de permissao para um cliente estilo PocketBase SDK
// (`cliente.collection(nome).metodo(...)`), generico o suficiente para
// qualquer agente futuro que use o mesmo SDK. Nao e especifico de IOPS —
// IOPS e apenas o primeiro consumidor (`apps/agent-runtime/src/iopsScope.js`).
//
// Efeito: envolve um cliente REAL (nunca o substitui, nunca reimplementa
// nenhuma chamada) e barra, ANTES da chamada de rede, qualquer metodo cuja
// acao (read/create/update/delete) nao esteja no escopo do agente para
// aquela collection. Metodos de autenticacao/realtime (nunca acesso a dado
// de negocio por si so) atravessam sem checagem de escopo — ver
// `METODOS_PASSTHROUGH` abaixo.
//
// Fail-closed por omissao: um metodo do SDK real que nao esteja no
// `mapaAcoes` nem em `METODOS_PASSTHROUGH` simplesmente NAO existe no
// proxy — nunca "passa despercebido", precisa ser adicionado
// explicitamente a um dos dois conjuntos.
import { podeAgente, PermissaoNegadaError } from './permissionModel.js';

const MAPA_ACOES_PADRAO = Object.freeze({
  getOne: 'read',
  getFirstListItem: 'read',
  getList: 'read',
  getFullList: 'read',
  create: 'create',
  update: 'update',
  delete: 'delete',
});

// Autenticacao/realtime — plumbing do SDK, nao acesso a dado de negocio da
// collection em si. Atravessam sem checagem (mas so existem no proxy se o
// metodo existir no objeto de collection real).
const METODOS_PASSTHROUGH = Object.freeze([
  'authRefresh', 'authWithPassword', 'subscribe', 'unsubscribe', 'requestPasswordReset',
]);

export function protegerCliente(clienteBase, escopo, opcoes = {}) {
  const mapaAcoes = opcoes.mapaAcoes || MAPA_ACOES_PADRAO;
  const onNegado = opcoes.onNegado; // hook opcional (ex.: metrica de violacao)

  return Object.freeze({
    collection(nome) {
      const colecaoReal = clienteBase.collection(nome);
      const proxy = {};
      for (const metodo of METODOS_PASSTHROUGH) {
        if (typeof colecaoReal[metodo] === 'function') {
          proxy[metodo] = (...args) => colecaoReal[metodo](...args);
        }
      }
      for (const [metodo, acao] of Object.entries(mapaAcoes)) {
        if (typeof colecaoReal[metodo] !== 'function') continue;
        // async deliberado: o SDK real (PocketBase) e sempre assincrono —
        // manter o proxy sempre assincrono tambem faz uma negacao de
        // permissao se comportar como QUALQUER outra falha de chamada
        // (promise rejeitada), nunca como um throw sincrono que um
        // `await cliente.collection(x).metodo()` no codigo do agente nao
        // esperaria receber fora de uma promise.
        proxy[metodo] = async (...args) => {
          if (!podeAgente(escopo, nome, acao)) {
            const erro = new PermissaoNegadaError(nome, acao);
            if (onNegado) onNegado(erro);
            throw erro;
          }
          return colecaoReal[metodo](...args);
        };
      }
      return Object.freeze(proxy);
    },
    get authStore() {
      return clienteBase.authStore;
    },
  });
}
