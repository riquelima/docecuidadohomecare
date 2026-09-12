// iconAuthorization.js — Missao 015 (ICON Foundation).
//
// Gate de autorizacao de ENTIDADE — distinto do Policy Layer/Permission
// Model (agent-os-core, Missoes 005/007), que decide "o agente ICON pode
// executar esta ACAO agora" (autonomia/escopo de collection). Este modulo
// decide uma pergunta diferente: "esta IDENTIDADE especifica pode ver ESTE
// contrato especifico" — autorizacao a nivel de registro, nunca de agente.
// Mesma separacao de conceitos ja estabelecida em `iwaAuthorization.js`
// (Missao 014, canal) vs. Policy Layer (acao) — aqui generalizada para
// dominio de dados (registro) vs. acao.
//
// ENUNCIADO (secao 6): "ICON nunca deve revelar contrato somente porque
// recebeu nome/CPF/telefone/mensagem. Validar identidade e autorizacao.
// Aplicar least privilege. Impedir acesso cruzado nao autorizado."
//
// Consome EXCLUSIVAMENTE a identidade ja resolvida por `isaIdentity.js`
// (Missao 011) — nunca re-resolve nem infere identidade a partir de texto.
// Formato esperado (isaIdentity.js::resolverIdentidade, status CONFIRMADO):
//   { status: 'CONFIRMADO', tipo, tipoReconhecido, id, organizacaoId, ... }
//
// DISCOVERY (Missao 015, achado CONFIRMADO por leitura direta de
// migrations): `contratos.paciente_id` e uma RELATION real e indexada
// (migration 006, `idx_contratos_pac`) — uma identidade tipo 'paciente' com
// `id` igual a esse campo e uma correspondencia confiavel, 1 hop, sem
// ambiguidade. JA `clientes` (migration 040) NAO possui nenhuma relation
// (FK) para `pacientes` nem para `contratos` — apenas campos de TEXTO
// livre (`lead_id`, `parentesco_paciente`), e `contratos.cliente_pagador`
// tambem e texto livre, nunca uma relation para `clientes`. Nao existe,
// portanto, um vinculo indexado e confiavel entre uma identidade tipo
// 'cliente' e um contrato especifico nesta versao do schema — inventar uma
// correspondencia por texto (nome/CPF/telefone) seria exatamente o que o
// enunciado proibe ("nunca revelar contrato somente por nome/CPF/
// telefone"). Por isso, identidade tipo 'cliente' e NEGADA por padrao
// nesta fundacao (ver docs/ai/DECISIONS.md D-0xx e PD-0xx — pendencia de
// schema, nao um bug do ICON).
export const TIPOS_INTERNOS = Object.freeze(['colaborador', 'sistema']);

export const NIVEL_ACESSO_ICON = Object.freeze({
  INTERNO: 'INTERNO', // identidade interna (colaborador/sistema) — mesmo nivel de leitura ja concedido pelas API Rules do banco a qualquer usuario autenticado
  PROPRIO: 'PROPRIO', // identidade externa consultando o PROPRIO registro vinculado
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
 * Autoriza (ou nega, sem lancar) o acesso de UMA identidade a UM contrato
 * ja carregado (precisa, no minimo, de `{ id, paciente_id }`). Nunca lanca
 * — negacao e um resultado estruturado valido, nunca uma excecao (mesma
 * filosofia de `iwaAuthorization.js`/`isaRouting.js`: nao-execucao e um
 * ESTADO explicito).
 *
 * @returns {{permitido: boolean, nivel: string, motivo?: string}}
 */
export function autorizarAcessoContrato(identidade, contrato) {
  if (!identidadeValida(identidade)) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_ICON.NEGADO,
      motivo: 'identidade ausente ou nao confirmada — ICON nunca infere identidade a partir de conteudo de mensagem',
    });
  }
  if (!identidade.tipoReconhecido) {
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_ICON.NEGADO,
      motivo: `tipo de identidade '${identidade.tipo}' nao reconhecido pela ISA — negado por padrao`,
    });
  }
  if (TIPOS_INTERNOS.includes(identidade.tipo)) {
    return Object.freeze({
      permitido: true,
      nivel: NIVEL_ACESSO_ICON.INTERNO,
      motivo: 'identidade interna (colaborador/sistema) — leitura equivalente a ja concedida pelas API Rules do banco',
    });
  }
  if (identidade.tipo === 'paciente') {
    if (!contrato) {
      return Object.freeze({ permitido: false, nivel: NIVEL_ACESSO_ICON.NEGADO, motivo: 'contrato nao encontrado' });
    }
    if (contrato.paciente_id === identidade.id) {
      return Object.freeze({ permitido: true, nivel: NIVEL_ACESSO_ICON.PROPRIO, motivo: 'contrato vinculado diretamente a este paciente (relation indexada)' });
    }
    return Object.freeze({
      permitido: false,
      nivel: NIVEL_ACESSO_ICON.NEGADO,
      motivo: 'contrato pertence a outro paciente — acesso cruzado negado',
    });
  }
  // cliente / cuidadora / profissional — sem vinculo indexado e confiavel a
  // contratos nesta versao do schema (ver cabecalho). Negado por padrao —
  // nunca inventa correspondencia por nome/CPF/telefone.
  return Object.freeze({
    permitido: false,
    nivel: NIVEL_ACESSO_ICON.NEGADO,
    motivo: `tipo '${identidade.tipo}' sem vinculo indexado e confiavel a contratos nesta fundacao (ver docs/ai/ICON-SECURITY.md §3)`,
  });
}
