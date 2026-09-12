// iopsAuthorization.js — Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 1 —
// IOPS Authorization).
//
// Gate de autorizacao de ENTIDADE para o IOPS (Intelligence Operacoes/
// Cobertura) — MESMO padrao ja estabelecido em `ipadAuthorization.js`
// (Missao 018, pacientes), `iconAuthorization.js` (Missao 015,
// contratos) e `iescAuthorization.js` (Missao POS-053-I, escalas):
// decide "esta IDENTIDADE especifica pode ver a ANALISE DE COBERTURA
// DESTE atendimento/paciente especifico" — autorizacao a nivel de
// registro, nunca de agente (essa continua sendo `policyLayer.js`/
// `permissionModel.js`, inalterados).
//
// ACHADO (missao de fechamento pos-hardening, FRENTE 1 — mesmo tipo de
// gap ja corrigido no IESC): ate esta missao,
// `iopsAgent.js::analisarCoberturaAtendimento` (unica tool do IOPS
// exposta a ISA, `patientFlowTools.js::registrarToolAnaliseCobertura`)
// aceitava `atendimentoId` sem NENHUMA verificacao de que a identidade
// chamadora tem vinculo com o paciente daquele atendimento — a tool nem
// sequer declarava `recebeIdentidade: true` (nao recebia identidade
// alguma, nem para auditoria). Ao contrario de IPAD/ICON/ICRM/IESC (que
// ja aplicam `{ipad,icon,icrm,iesc}Authorization.js` antes de devolver
// qualquer dado), o IOPS dependia inteiramente de o roteamento
// multi-agente (`isaPatientScaleFlow.js`) chamar o IPAD PRIMEIRO — o que
// so acontece quando a mensagem gera roteamento MULTI_DOMAIN E o
// workflow `PATIENT_SCALE_COVERAGE_CHAIN` e de fato selecionado. Uma
// mensagem de dominio unico (ex.: "verifique a cobertura do atendimento
// AT-00099", sem nenhuma outra palavra de dominio) roteia direto para o
// IOPS (`isaDecisionEngine.js::decidirDominioUnico` -> DIRECT_TOOL) e
// chamava `analisarCoberturaAtendimento` com QUALQUER `atendimentoId`, de
// QUALQUER identidade (inclusive nao-interna/nao-vinculada), sem checagem
// alguma — gap real e comprovado por leitura direta do codigo (mesmo
// padrao estrutural do achado ja corrigido no IESC, nenhuma execucao
// real necessaria para confirmar a ausencia estrutural da checagem).
//
// Reusa EXATAMENTE o mesmo modelo de `ipadAuthorization.js`/
// `iescAuthorization.js` (mesma tabela TIPOS_INTERNOS, mesmo raciocinio
// PROPRIO/INTERNO/NEGADO) — nunca um segundo modelo de autorizacao
// paralelo. `paciente.id === identidade.id` continua sendo a MESMA
// relacao direta ja documentada nos outros tres agentes (identidade tipo
// 'paciente' carrega o proprio id do registro em `pacientes`, resolvido
// pela ISA — nunca re-inferido aqui).
//
// DIFERENCA ESTRUTURAL EM RELACAO AO IESC (documentada, nao um desvio):
// o recurso do IOPS e um ATENDIMENTO (`atendimentoId`), nao um paciente
// direto — o paciente e derivado de `atendimento.paciente_id`
// (`iopsAgent.js::carregarContexto`, ja existente, inalterado). Esta
// autorizacao recebe o PACIENTE ja carregado (mesmo contrato de
// `autorizarAcessoEscalaPaciente`) — quem carrega o atendimento e deriva
// o paciente e o wrapper em `iopsAgent.js`, nunca este arquivo (este
// arquivo nunca toca `pb`/rede, mesma disciplina dos outros tres).
export const TIPOS_INTERNOS = Object.freeze(['colaborador', 'sistema']);

export const NIVEL_ACESSO_IOPS = Object.freeze({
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
 * Autoriza (ou nega, sem lancar) o acesso de UMA identidade a analise de
 * cobertura de UM atendimento cujo paciente ja foi carregado (precisa,
 * no minimo, de `{ id }`). Nunca lanca — negacao e um resultado
 * estruturado valido, nunca uma excecao (mesma filosofia de
 * `ipadAuthorization.js`/`iescAuthorization.js`).
 *
 * @returns {{permitido: boolean, nivel: string, motivo?: string}}
 */
export function autorizarAcessoCoberturaPaciente(identidade, paciente) {
  if (!identidadeValida(identidade)) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IOPS.NEGADO,
      motivo: 'identidade ausente ou nao confirmada — IOPS nunca infere identidade a partir de conteudo de mensagem',
    });
  }
  if (!identidade.tipoReconhecido) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IOPS.NEGADO,
      motivo: `tipo de identidade '${identidade.tipo}' nao reconhecido pela ISA — negado por padrao`,
    });
  }
  if (TIPOS_INTERNOS.includes(identidade.tipo)) {
    return Object.freeze({
      permitido: true,
      nivel: NIVEL_ACESSO_IOPS.INTERNO,
      motivo: 'identidade interna (colaborador/sistema) — leitura equivalente a ja concedida pelas API Rules do banco',
    });
  }
  if (identidade.tipo === 'paciente') {
    if (!paciente) {
      return Object.freeze({ permitido: false, nivel: NIVEL_ACESSO_IOPS.NEGADO, motivo: 'paciente do atendimento nao encontrado' });
    }
    if (paciente.id === identidade.id) {
      return Object.freeze({ permitido: true, nivel: NIVEL_ACESSO_IOPS.PROPRIO, motivo: 'identidade e o proprio paciente do atendimento (id identico)' });
    }
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IOPS.NEGADO,
      motivo: 'atendimento pertence a outro paciente — acesso cruzado negado',
    });
  }
  // cliente / cuidadora / profissional — sem vinculo indexado e confiavel
  // a um paciente especifico (mesma decisao ja registrada em
  // ipadAuthorization.js/iescAuthorization.js) — negado por padrao, nunca
  // inventa correspondencia por nome/CPF/telefone.
  return Object.freeze({
    permitido: false,
    nivel: NIVEL_ACESSO_IOPS.NEGADO,
    motivo: `tipo '${identidade.tipo}' sem vinculo indexado e confiavel a um paciente especifico`,
  });
}
