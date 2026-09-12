// iescAuthorization.js — Missao POS-053-I (Hardening de Seguranca de
// Identidade, FRENTE 1 do enunciado "MASTER MISSION").
//
// Gate de autorizacao de ENTIDADE para o IESC (Intelligence Escalas) —
// MESMO padrao ja estabelecido em `ipadAuthorization.js` (Missao 018,
// pacientes) e `iconAuthorization.js` (Missao 015, contratos): decide
// "esta IDENTIDADE especifica pode ver a ESCALA/GRADE DESTE paciente
// especifico" — autorizacao a nivel de registro, nunca de agente (essa
// continua sendo `policyLayer.js`/`permissionModel.js`, inalterados).
//
// ACHADO (missao de hardening pos-053-I, FRENTE 1): ate esta missao,
// `iescAgent.js::identificarLacunasEscala` (unica tool do IESC exposta a
// ISA, `patientFlowTools.js::registrarToolLacunasEscala`) aceitava
// `pacienteId` sem NENHUMA verificacao de que a identidade chamadora
// tem vinculo com aquele paciente — ao contrario de IPAD/ICON/ICRM (que
// ja aplicam `{ipad,icon,icrm}Authorization.js` antes de devolver
// qualquer dado), o IESC dependia inteiramente de o roteamento
// multi-agente (`isaPatientScaleFlow.js`) chamar IPAD PRIMEIRO — o que so
// acontece quando a mensagem gera roteamento MULTI_DOMAIN. Uma mensagem
// de dominio UNICO (ex.: "verifique a escala do paciente PAC-00099", sem
// nenhuma outra palavra de dominio) roteia direto para IESC
// (`isaDecisionEngine.js::decidirDominioUnico` -> DIRECT_TOOL) e chamava
// `identificarLacunasEscala` com QUALQUER `pacienteId`, de QUALQUER
// identidade (inclusive nao-interna/nao-vinculada), sem checagem alguma —
// gap real e comprovado por leitura direta do codigo (nenhuma execucao
// real necessaria para confirmar a ausencia estrutural da checagem).
//
// Reusa EXATAMENTE o mesmo modelo de `ipadAuthorization.js` (mesma tabela
// TIPOS_INTERNOS, mesmo raciocinio PROPRIO/INTERNO/NEGADO) — nunca um
// segundo modelo de autorizacao paralelo. `paciente.id === identidade.id`
// continua sendo a MESMA relacao direta ja documentada/discovered em
// `ipadAuthorization.js` (identidade tipo 'paciente' carrega o proprio id
// do registro em `pacientes`, resolvido pela ISA — nunca re-inferido
// aqui).
export const TIPOS_INTERNOS = Object.freeze(['colaborador', 'sistema']);

export const NIVEL_ACESSO_IESC = Object.freeze({
  INTERNO: 'INTERNO',
  PROPRIO: 'PROPRIO',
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
 * Autoriza (ou nega, sem lancar) o acesso de UMA identidade a escala/grade
 * de UM paciente ja carregado (precisa, no minimo, de `{ id }`). Nunca
 * lanca — negacao e um resultado estruturado valido, nunca uma excecao
 * (mesma filosofia de `ipadAuthorization.js`/`iconAuthorization.js`).
 *
 * @returns {{permitido: boolean, nivel: string, motivo?: string}}
 */
export function autorizarAcessoEscalaPaciente(identidade, paciente) {
  if (!identidadeValida(identidade)) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IESC.NEGADO,
      motivo: 'identidade ausente ou nao confirmada — IESC nunca infere identidade a partir de conteudo de mensagem',
    });
  }
  if (!identidade.tipoReconhecido) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IESC.NEGADO,
      motivo: `tipo de identidade '${identidade.tipo}' nao reconhecido pela ISA — negado por padrao`,
    });
  }
  if (TIPOS_INTERNOS.includes(identidade.tipo)) {
    return Object.freeze({
      permitido: true,
      nivel: NIVEL_ACESSO_IESC.INTERNO,
      motivo: 'identidade interna (colaborador/sistema) — leitura equivalente a ja concedida pelas API Rules do banco',
    });
  }
  if (identidade.tipo === 'paciente') {
    if (!paciente) {
      return Object.freeze({ permitido: false, nivel: NIVEL_ACESSO_IESC.NEGADO, motivo: 'paciente nao encontrado' });
    }
    if (paciente.id === identidade.id) {
      return Object.freeze({ permitido: true, nivel: NIVEL_ACESSO_IESC.PROPRIO, motivo: 'identidade e o proprio paciente (id identico)' });
    }
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IESC.NEGADO,
      motivo: 'escala pertence a outro paciente — acesso cruzado negado',
    });
  }
  // cliente / cuidadora / profissional — sem vinculo indexado e confiavel
  // a um paciente especifico (mesma decisao ja registrada em
  // ipadAuthorization.js/iconAuthorization.js) — negado por padrao, nunca
  // inventa correspondencia por nome/CPF/telefone.
  return Object.freeze({
    permitido: false,
    nivel: NIVEL_ACESSO_IESC.NEGADO,
    motivo: `tipo '${identidade.tipo}' sem vinculo indexado e confiavel a um paciente especifico`,
  });
}
