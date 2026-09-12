// ipadAuthorization.js — Missao 018 (IPAD Foundation).
//
// Gate de autorizacao de ENTIDADE — distinto do Policy Layer/Permission
// Model (agent-os-core, Missoes 005/007), que decide "o agente IPAD pode
// executar esta ACAO agora" (autonomia/escopo de collection). Este modulo
// decide uma pergunta diferente: "esta IDENTIDADE especifica pode ver
// ESTE paciente especifico" — autorizacao a nivel de registro, nunca de
// agente. Mesmo padrao ja estabelecido em `iconAuthorization.js` (Missao
// 015, contratos) e `iwaAuthorization.js` (Missao 014, canal).
//
// ENUNCIADO (secao 4): "Nunca liberar dados de um paciente apenas por
// nome/telefone/CPF/texto da mensagem. Exigir vinculo/autorizacao
// comprovavel." Consome EXCLUSIVAMENTE a identidade ja resolvida por
// `isaIdentity.js` (Missao 011) — nunca re-resolve nem infere identidade a
// partir de texto.
//
// DISCOVERY (Missao 018, achado CONFIRMADO por leitura direta): a relacao
// mais direta e confiavel possivel — quando a identidade e do tipo
// 'paciente', `identidade.id` (resolvido pela ISA) e o PROPRIO id do
// registro em `pacientes` (nao ha um segundo campo de vinculo a
// verificar, ao contrario de `contratos.paciente_id`, que e uma relation
// separada apontando para um paciente). Reafirmado (mesmo achado ja
// documentado em `iconAuthorization.js`/`ICON-SECURITY.md`, Missao 015,
// nao reinvestigado nesta missao): `clientes` NAO possui relation (FK)
// indexada para `pacientes` — apenas campos de texto livre
// (`parentesco_paciente`, etc.) — logo identidade tipo 'cliente' e negada
// por padrao, pela MESMA razao ja registrada para o ICON (nao inventar
// correspondencia por texto).
export const TIPOS_INTERNOS = Object.freeze(['colaborador', 'sistema']);

export const NIVEL_ACESSO_IPAD = Object.freeze({
  INTERNO: 'INTERNO', // identidade interna (colaborador/sistema) — mesmo nivel de leitura ja concedido pelas API Rules do banco a qualquer usuario autenticado
  PROPRIO: 'PROPRIO', // identidade externa (o proprio paciente) consultando o PROPRIO registro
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
 * Autoriza (ou nega, sem lancar) o acesso de UMA identidade a UM paciente
 * ja carregado (precisa, no minimo, de `{ id }`). Nunca lanca — negacao e
 * um resultado estruturado valido, nunca uma excecao (mesma filosofia de
 * `iconAuthorization.js`/`iwaAuthorization.js`/`isaRouting.js`).
 *
 * @returns {{permitido: boolean, nivel: string, motivo?: string}}
 */
export function autorizarAcessoPaciente(identidade, paciente) {
  if (!identidadeValida(identidade)) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IPAD.NEGADO,
      motivo: 'identidade ausente ou nao confirmada — IPAD nunca infere identidade a partir de conteudo de mensagem',
    });
  }
  if (!identidade.tipoReconhecido) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IPAD.NEGADO,
      motivo: `tipo de identidade '${identidade.tipo}' nao reconhecido pela ISA — negado por padrao`,
    });
  }
  if (TIPOS_INTERNOS.includes(identidade.tipo)) {
    return Object.freeze({
      permitido: true,
      nivel: NIVEL_ACESSO_IPAD.INTERNO,
      motivo: 'identidade interna (colaborador/sistema) — leitura equivalente a ja concedida pelas API Rules do banco',
    });
  }
  if (identidade.tipo === 'paciente') {
    if (!paciente) {
      return Object.freeze({ permitido: false, nivel: NIVEL_ACESSO_IPAD.NEGADO, motivo: 'paciente nao encontrado' });
    }
    if (paciente.id === identidade.id) {
      return Object.freeze({ permitido: true, nivel: NIVEL_ACESSO_IPAD.PROPRIO, motivo: 'identidade e o proprio paciente (id identico)' });
    }
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_IPAD.NEGADO,
      motivo: 'registro pertence a outro paciente — acesso cruzado negado',
    });
  }
  // cliente / cuidadora / profissional — sem vinculo indexado e confiavel a
  // um paciente especifico nesta fundacao (ver cabecalho). Negado por
  // padrao — nunca inventa correspondencia por nome/CPF/telefone.
  return Object.freeze({
    permitido: false,
    nivel: NIVEL_ACESSO_IPAD.NEGADO,
    motivo: `tipo '${identidade.tipo}' sem vinculo indexado e confiavel a um paciente especifico nesta fundacao (ver docs/ai/IPAD-AUTHORIZATION.md)`,
  });
}
