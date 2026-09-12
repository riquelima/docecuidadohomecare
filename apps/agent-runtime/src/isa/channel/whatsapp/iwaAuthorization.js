// iwaAuthorization.js — Missao 014, secao 2: AUTORIZACAO.
//
// IDENTITY -> AUTHORIZATION -> ISA. Este e o gate de autorizacao de
// CANAL: decide, a partir do STATUS de identidade ja resolvido por
// `iwaIdentity.js`, se a mensagem pode sequer chegar a ISA. E
// deliberadamente SEPARADO do Policy Layer/Permission Model de
// `agent-os-core` (Missao 005/007), que continua sendo aplicado, sem
// nenhuma alteracao, DENTRO de `isaCore.processarSolicitacao` no momento
// em que um agente de dominio de fato tenta executar uma acao — dois
// gates independentes, nunca fundidos, cada um fail-closed por si so:
//
//   1. iwaAuthorization (este modulo) — "este remetente pode conversar
//      com o sistema, mesmo que so para uma resposta generica?"
//   2. Policy Layer/Permission Model (agent-os-core, inalterado) — "esta
//      ACAO especifica, deste agente de dominio, sobre este dado, e
//      permitida?"
//
// "Negar por default" (enunciado): qualquer status alem de CONHECIDO/
// DESCONHECIDO e negado. DESCONHECIDO ainda e permitido a alcancar a ISA
// porque e o mesmo comportamento ja testado desde a Missao 011/012/013 —
// um remetente sem identidade resolvida ainda recebe uma resposta (a ISA
// ja trata identidade PENDENTE como "sem acesso a nada sensivel", nunca
// concede leitura de dado privado so por reconhecer o numero, enunciado
// desta e da Missao 013). Bloquear TODO desconhecido aqui quebraria o
// caso de primeiro contato (ex.: um lead perguntando algo publico) sem
// nenhum ganho real de seguranca, ja que a autorizacao de dado sensivel
// nunca dependeu de identidade estar "resolvida" e sim do Policy Layer.
import { STATUS_IDENTIDADE_IWA } from './iwaIdentity.js';

const PERMITIDOS_POR_PADRAO = Object.freeze([
  STATUS_IDENTIDADE_IWA.CONHECIDO,
  STATUS_IDENTIDADE_IWA.DESCONHECIDO,
]);

/**
 * `identidadeResolvida` — saida de `resolverIdentidadeWhatsapp`. Nunca
 * lanca — devolve `{permitido, motivo}`, sempre auditavel pelo chamador.
 */
export function autorizarAcessoIwa(identidadeResolvida) {
  const status = identidadeResolvida && identidadeResolvida.status;
  if (PERMITIDOS_POR_PADRAO.includes(status)) {
    return Object.freeze({ permitido: true, motivo: null, status });
  }
  const motivos = {
    [STATUS_IDENTIDADE_IWA.AMBIGUO]: 'identidade ambigua — nao e possivel confirmar com seguranca a quem o numero pertence',
    [STATUS_IDENTIDADE_IWA.DESABILITADO]: 'cadastro encontrado porem desabilitado (status nao ativo)',
    [STATUS_IDENTIDADE_IWA.NAO_AUTORIZADO]: 'numero explicitamente nao autorizado para este canal',
  };
  return Object.freeze({
    permitido: false,
    motivo: motivos[status] || `status de identidade desconhecido: '${status}' — negado por padrao (fail-closed)`,
    status,
  });
}

/**
 * Mensagem generica, segura (nunca revela detalhe do cadastro/motivo
 * interno) enviada de volta ao usuario quando `autorizarAcessoIwa` nega
 * acesso — o unico texto que o adaptador envia neste ramo.
 */
export function mensagemDeNegacaoIwa() {
  return 'No momento nao foi possivel confirmar sua identidade para continuar por este canal. ' +
    'Por favor, entre em contato pelos canais oficiais de atendimento.';
}
