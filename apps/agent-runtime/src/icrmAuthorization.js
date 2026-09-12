// icrmAuthorization.js — Missao 019 (ICRM Foundation).
//
// Gate de autorizacao de ENTIDADE — distinto do Policy Layer/Permission
// Model (agent-os-core, Missoes 005/007), que decide "o agente ICRM pode
// executar esta ACAO agora" (autonomia/escopo de collection). Este modulo
// decide uma pergunta diferente: "esta IDENTIDADE especifica pode ver ESTA
// entidade comercial especifica (lead/estudo comercial/proposta)" —
// autorizacao a nivel de registro, nunca de agente. Mesmo padrao ja
// estabelecido em `iconAuthorization.js` (Missao 015, contratos) e
// `ipadAuthorization.js` (Missao 018, pacientes) — generalizado aqui para
// TRES tipos de entidade, nao apenas um.
//
// ENUNCIADO (secao 4 — DOMAIN AUTHORIZATION): "Nunca permitir consulta ou
// exposicao de lead/cliente apenas por nome, telefone ou texto. Exigir
// identidade + autorizacao comprovavel." Consome EXCLUSIVAMENTE a
// identidade ja resolvida por `isaIdentity.js` (Missao 011) — nunca
// re-resolve nem infere identidade a partir de texto.
//
// DISCOVERY (Missao 019, achados CONFIRMADOS por leitura direta das
// migrations reais — ver docs/ai/CRM-DOMAIN-MAP.md para o detalhe
// completo):
//
//   1. `leads` (migration 036): `responsavel_id` e TEXTO livre, NUNCA uma
//      relation para nenhuma collection de identidade. Nao existe, alem
//      disso, nenhum tipo de identidade 'lead' em
//      `isaIdentity.js::TIPOS_ENTIDADE_CONHECIDOS` — um lead e um
//      prospecto PRE-cliente, sem nenhum canal de autoatendimento nesta
//      versao do sistema. Conclusao: NENHUMA identidade externa (paciente/
//      cliente/cuidadora/profissional) pode, nesta fundacao, ter um
//      vinculo indexado e confiavel a um lead especifico — acesso a
//      `lead` e NEGADO por padrao para toda identidade externa, sem
//      excecao, independente do id consultado.
//
//   2. `estudos_comerciais` (migration 034): possui apenas campos de
//      SNAPSHOT em JSON (`lead_referencia`, `responsavel_referencia`,
//      `paciente_nome_referencia` como texto) — nenhuma relation (FK)
//      para `pacientes`, `clientes` ou qualquer outra collection de
//      identidade. Mesma conclusao do item 1: acesso a `estudo_comercial`
//      e NEGADO por padrao para toda identidade externa.
//
//   3. `propostas` (migration 007 + expand 035/046): `paciente_id` E UMA
//      RELATION REAL E INDEXADA para `pacientes` (unico vinculo indexado
//      confiavel em todo o dominio CRM). `lead_id`/`cliente_id` (migration
//      046) sao TEXTO livre — nao uma relation. Conclusao: uma identidade
//      tipo 'paciente' cujo `id` seja igual a `proposta.paciente_id` tem
//      um vinculo comprovavel (PROPRIO); qualquer outro tipo externo
//      (cliente/cuidadora/profissional) continua NEGADO por padrao para
//      proposta, pela mesma razao dos itens 1/2 (nao inventar
//      correspondencia por texto).
export const TIPOS_INTERNOS = Object.freeze(['colaborador', 'sistema']);

export const TIPOS_ENTIDADE_COMERCIAL = Object.freeze(['lead', 'estudo_comercial', 'proposta']);

export const NIVEL_ACESSO_ICRM = Object.freeze({
  INTERNO: 'INTERNO', // identidade interna (colaborador/sistema) — mesmo nivel de leitura ja concedido pelas API Rules do banco a qualquer usuario autenticado
  PROPRIO: 'PROPRIO', // identidade externa (paciente) consultando a PROPRIA proposta vinculada
  NEGADO: 'NEGADO',
});

function identidadeValida(identidade) {
  return Boolean(
    identidade &&
    identidade.status === 'CONFIRMADO' &&
    identidade.tipo &&
    identidade.id
  );
}

/**
 * Autoriza (ou nega, sem lancar) o acesso de UMA identidade a UMA entidade
 * comercial ja carregada (`entidade`), dado o `tipoEntidade` ('lead' |
 * 'estudo_comercial' | 'proposta'). Nunca lanca — negacao e um resultado
 * estruturado valido, nunca uma excecao (mesma filosofia de
 * `iconAuthorization.js`/`ipadAuthorization.js`/`isaRouting.js`).
 *
 * @param {object} identidade - identidade ja resolvida por isaIdentity.js
 * @param {object} entidade - registro real (lead | estudo_comercial | proposta)
 * @param {'lead'|'estudo_comercial'|'proposta'} tipoEntidade
 * @returns {{permitido: boolean, nivel: string, motivo?: string}}
 */
export function autorizarAcessoComercial(identidade, entidade, tipoEntidade) {
  if (!TIPOS_ENTIDADE_COMERCIAL.includes(tipoEntidade)) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_ICRM.NEGADO,
      motivo: `tipoEntidade '${tipoEntidade}' invalido — esperado um de: ${TIPOS_ENTIDADE_COMERCIAL.join(', ')}`,
    });
  }
  if (!identidadeValida(identidade)) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_ICRM.NEGADO,
      motivo: 'identidade ausente ou nao confirmada — ICRM nunca infere identidade a partir de conteudo de mensagem',
    });
  }
  if (!identidade.tipoReconhecido) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_ICRM.NEGADO,
      motivo: `tipo de identidade '${identidade.tipo}' nao reconhecido pela ISA — negado por padrao`,
    });
  }
  if (TIPOS_INTERNOS.includes(identidade.tipo)) {
    return Object.freeze({
      permitido: true,
      nivel: NIVEL_ACESSO_ICRM.INTERNO,
      motivo: 'identidade interna (colaborador/sistema) — leitura equivalente a ja concedida pelas API Rules do banco',
    });
  }
  // Identidade EXTERNA (paciente/cliente/cuidadora/profissional) a partir
  // daqui — so ha um caminho comprovavel em todo o dominio CRM (item 3 do
  // cabecalho): 'paciente' vs. 'proposta.paciente_id'.
  if (tipoEntidade === 'proposta') {
    if (!entidade) {
      return Object.freeze({ permitido: false, nivel: NIVEL_ACESSO_ICRM.NEGADO, motivo: 'proposta nao encontrada' });
    }
    if (identidade.tipo === 'paciente' && entidade.paciente_id === identidade.id) {
      return Object.freeze({ permitido: true, nivel: NIVEL_ACESSO_ICRM.PROPRIO, motivo: 'proposta vinculada diretamente a este paciente (relation indexada, migration 046)' });
    }
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_ICRM.NEGADO,
      motivo: 'proposta pertence a outro paciente, ou tipo de identidade sem vinculo indexado a proposta — acesso negado',
    });
  }
  // 'lead' e 'estudo_comercial' — sem NENHUM vinculo indexado e confiavel a
  // identidade externa nesta versao do schema (itens 1/2 do cabecalho).
  // NEGADO por padrao, sempre — nunca inventa correspondencia por
  // nome/telefone/e-mail/texto.
  return Object.freeze({
    permitido: false,
    nivel: NIVEL_ACESSO_ICRM.NEGADO,
    motivo: `tipo '${identidade.tipo}' sem vinculo indexado e confiavel a '${tipoEntidade}' nesta fundacao — acesso restrito a identidade interna (ver docs/ai/ICRM-AUTHORIZATION.md)`,
  });
}
