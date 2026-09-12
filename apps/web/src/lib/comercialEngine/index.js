/**
 * comercialEngine — orquestração única de Contrato + Configuração de Faturamento.
 *
 * TASK-COMERCIAL-002: elimina a duplicação de lógica de ESCRITA que existia em 3
 * pontos independentes (ConfigFinanceiraPage.jsx, workflowExecutor.js/
 * CONVERSAO_PROPOSTA, PacienteFormModal.jsx). TASK-FIN-001: adiciona a API pública
 * de LEITURA (ver ./leitura.js), preparando a Sprint Financeira — os motores de
 * cálculo que hoje leem campos legados de `pacientes` (IMPACT-001) vão consultar
 * este módulo na Fase 2 do PLANO_MIGRACAO_COMERCIAL, em vez de consultar
 * `contratos`/`config_faturamento` diretamente.
 *
 * Não conhece React, componentes ou telas. Não altera Financial Engine, Document
 * Engine, Competências, Recebimentos, Pagamentos, Workflow nem regras de cálculo —
 * apenas orquestra a leitura/escrita nas duas coleções acima. Segue o padrão de
 * resultado estruturado já usado no projeto (ok/erro com código, ver
 * comercialEngine/errorCodes.js).
 *
 * Contrato de entrada das funções de escrita (mesmo shape em todos os pontos de
 * chamada):
 *   {
 *     pacienteId: string,
 *     contrato: { numero, cliente_pagador, vigencia_inicio, vigencia_fim, status },
 *     config:   { base_calculo, ciclo, gatilho_data, dia_vencimento, valor_fixo,
 *                 regime, competencia_vencimento, vigencia_inicio },
 *     origem:   string,
 *   }
 * `vigencia_fim` (Fase C, Grupo 2, 2026-07-14): opcional, só grava se enviado
 * pelo chamador — mantém o contrato aberto (sem data de término) quando ausente.
 * Quem ainda só tem o campo legado `tipo_cobranca` (PacienteFormModal) deve traduzir
 * primeiro com `mapearTipoCobrancaLegado()` (ver mapeamentoLegado.js) antes de
 * montar `config`.
 */

import { configFaturamento as cfSvc } from '@/services/financeiroService';
import { contratos as contratosSvc } from '@/services/contratosService';
import { espelharContratoNoFinanceiro } from '@/lib/commercialProjectionEngine';
import { CE_ERROR_CODES, CE_MESSAGES, STATUS_CONFIG_COMERCIAL } from './errorCodes';
import {
  buscarContratoAtivo,
  buscarContratoParaSincronizacao,
  buscarConfigAtivaPorContrato,
  buscarConfiguracaoComercial,
  validarConfiguracaoComercial,
  buscarConfiguracoesComerciais,
} from './leitura';

const hoje = () => new Date().toISOString().slice(0, 10);

const erro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: { codigo, mensagem: mensagemExtra || CE_MESSAGES[codigo], ...detalhes },
});
const sucesso = (dados) => ({ ok: true, ...dados });

function montarPayloadConfig(config, contratoId, vigenciaInicio, origem) {
  // E2.4-Financeiro: o núcleo comercial vem da PROJEÇÃO oficial
  // (espelharContratoNoFinanceiro — MESMA fonte do workflow de ativação;
  // paridade por construção, teste permanente espelhamento-financeiro).
  // Este módulo segue dono só da orquestração: vínculo, vigência, ativo, origem.
  return {
    ...espelharContratoNoFinanceiro(config),
    contrato_id: contratoId,
    vigencia_inicio: vigenciaInicio,
    ativo: true,
    origem,
  };
}

/**
 * Cria um contrato novo + sua configuração de faturamento.
 * Recusa (COM005) se já existir contrato ativo para o paciente — o chamador deve
 * usar `atualizarContratoCompleto()` nesse caso, ou `sincronizarContrato()` se não
 * souber de antemão qual dos dois casos se aplica. Recusa também (COM003) se a
 * checagem de duplicidade encontrar mais de um contrato ativo simultâneo.
 * Atômico: se a config falhar após o contrato ser criado, o contrato é revertido —
 * nunca deixa um contrato "órfão" sem configuração.
 *
 * TASK-FIN-001: reutiliza `buscarContratoParaSincronizacao()` (leitura.js) em vez
 * de consultar `contratos` diretamente. Fase C (Achado 3, 2026-07-14): antes usava
 * `buscarContratoAtivo()` (vigente-only) para esta checagem de duplicidade — como
 * todo contrato nasce `rascunho`, essa checagem nunca reconhecia um contrato
 * recém-criado, permitindo criar um segundo (ver `leitura.js` para o detalhe
 * completo). `buscarContratoParaSincronizacao()` reconhece qualquer contrato
 * aberto (não-encerrado), corrigindo a duplicidade sem alterar a semântica
 * vigente-only usada pelo financeiro (`buscarContratoAtivo`, inalterada).
 */
export async function criarContratoCompleto({ pacienteId, contrato = {}, config = {}, origem = 'manual' }) {
  if (!pacienteId) return erro(CE_ERROR_CODES.COM007);

  const resAtivo = await buscarContratoParaSincronizacao(pacienteId);
  if (!resAtivo.ok) return resAtivo; // COM006/COM003
  if (resAtivo.contrato) {
    return erro(CE_ERROR_CODES.COM005, null, { contratoId: resAtivo.contrato.id });
  }

  const vigenciaInicio = contrato.vigencia_inicio || config.vigencia_inicio || hoje();
  let novoContrato;
  try {
    novoContrato = await contratosSvc.criar({
      paciente_id: pacienteId,
      numero: contrato.numero || '',
      cliente_pagador: contrato.cliente_pagador || '',
      vigencia_inicio: vigenciaInicio,
      // Bug corrigido (Fase C, 2026-07-14): a migration 056 removeu 'ativo'
      // do vocabulário válido de `contratos.status` (agora
      // rascunho/enviado/assinado/vigente/suspenso/encerrado) e migrou os
      // registros antigos para 'vigente', mas este default não foi
      // atualizado — todo contrato criado por este caminho (sincronizarComercial,
      // chamado por PacienteFormModal) tentava gravar um valor de enum que
      // não existe mais. 'rascunho' é o estado inicial correto: este fluxo
      // não confirma assinatura (não recebe status_contrato/data_assinatura
      // do formulário), mesmo padrão do pipeline oficial
      // (workflowExecutor.criarContratoRascunhoWF sempre nasce 'rascunho';
      // só vira 'vigente' via ativarContratoWF, após assinatura confirmada).
      status: contrato.status || 'rascunho',
      origem,
    });
  } catch (e) {
    return erro(CE_ERROR_CODES.COM006, `Falha ao criar contrato: ${e.message}`);
  }

  try {
    const novaConfig = await cfSvc.criar(montarPayloadConfig(config, novoContrato.id, vigenciaInicio, origem));
    return sucesso({ contrato: novoContrato, config: novaConfig });
  } catch (e) {
    try { await contratosSvc.deletar(novoContrato.id); } catch (_e2) { /* best-effort — contrato ficará órfão, visível em auditoria */ }
    return erro(CE_ERROR_CODES.COM006, `Falha ao criar configuração de faturamento (contrato revertido): ${e.message}`);
  }
}

/**
 * Atualiza o contrato ativo existente do paciente (e sua configuração de
 * faturamento). Recusa (COM004) se não existir contrato ativo, (COM003) se houver
 * mais de um contrato ativo simultâneo, e (COM008) se o contrato já tiver mais de
 * uma configuração ativa simultânea — em nenhum desses casos corrige
 * automaticamente.
 *
 * TASK-FIN-001: reutiliza `buscarContratoParaSincronizacao()`/
 * `buscarConfigAtivaPorContrato()` em vez de consultar `contratos`/
 * `config_faturamento` diretamente. Antes desta tarefa, esta função não
 * detectava configs duplicadas — apenas pegava a primeira encontrada; agora
 * recusa e reporta, alinhado ao restante do engine. Fase C (Achado 3): usa
 * `buscarContratoParaSincronizacao()` (qualquer contrato aberto) em vez de
 * `buscarContratoAtivo()` (vigente-only) — pelo mesmo motivo de
 * `criarContratoCompleto`, ver comentário lá.
 *
 * BUG-026 (Fase C, Grupo 2, Achado 4, 2026-07-14): esta função calculava
 * `vigenciaInicio` mas nunca persistia `numero`/`cliente_pagador`/
 * `vigencia_inicio`/`vigencia_fim` no contrato já existente — só atualizava
 * `config_faturamento`. Uma segunda edição do paciente descartava
 * silenciosamente qualquer mudança nesses campos do contrato. Corrigido:
 * atualiza o contrato só com os campos que o chamador de fato enviar (nunca
 * apaga com vazio um campo que o chamador não passou — ex.:
 * `ConfigFinanceiraPage.jsx` não manda `contrato.numero`). Não toca em
 * `status`/`data_assinatura` — ligados ao ciclo de vida contratual (Grupo 5,
 * bloqueado até definição do vocabulário).
 */
export async function atualizarContratoCompleto({ pacienteId, contrato = {}, config = {}, origem = 'manual' }) {
  if (!pacienteId) return erro(CE_ERROR_CODES.COM007);

  const resAtivo = await buscarContratoParaSincronizacao(pacienteId);
  if (!resAtivo.ok) return resAtivo; // COM006/COM003
  if (!resAtivo.contrato) return erro(CE_ERROR_CODES.COM004);

  let contratoAtivo = resAtivo.contrato;
  const vigenciaInicio = contrato.vigencia_inicio || config.vigencia_inicio || contratoAtivo.vigencia_inicio || hoje();

  const patchContrato = {};
  if (contrato.numero !== undefined) patchContrato.numero = contrato.numero;
  if (contrato.cliente_pagador !== undefined) patchContrato.cliente_pagador = contrato.cliente_pagador;
  if (contrato.vigencia_inicio) patchContrato.vigencia_inicio = contrato.vigencia_inicio;
  if (contrato.vigencia_fim !== undefined) patchContrato.vigencia_fim = contrato.vigencia_fim;
  // GAP-UI-006 (CICLO 14): `contratos.dia_vencimento` e
  // `config_faturamento.dia_vencimento` são campos DIFERENTES com públicos
  // diferentes — o primeiro é impresso nos documentos gerados
  // (`documentContextBuilder.js:126` e os mappers de fatura/contrato/estudo),
  // o segundo é o que `_calcularDataVencimento` consome para o Recebimento.
  // Deixá-los divergir faz o contrato impresso prometer um dia e o sistema
  // cobrar em outro. Quem edita a configuração passa a manter os dois
  // alinhados; o caminho inverso está em `ContratoFormModal`.
  if (contrato.dia_vencimento !== undefined) patchContrato.dia_vencimento = contrato.dia_vencimento;

  if (Object.keys(patchContrato).length > 0) {
    try {
      contratoAtivo = await contratosSvc.atualizar(contratoAtivo.id, patchContrato);
    } catch (e) {
      return erro(CE_ERROR_CODES.COM006, `Falha ao atualizar contrato: ${e.message}`);
    }
  }

  const resConfig = await buscarConfigAtivaPorContrato(contratoAtivo.id);
  if (!resConfig.ok) return resConfig; // COM006/COM008

  try {
    // GAP-UI-005 (CICLO 14): ao ATUALIZAR uma config existente, o payload é
    // montado sobre ela — semântica de patch, não de substituição. Antes,
    // `montarPayloadConfig` aplicava os defaults de
    // `espelharContratoNoFinanceiro` a tudo que o chamador não enviasse: quem
    // quisesse mudar só o dia de vencimento reescrevia `base_calculo` para
    // `valor_fixo` e apagava o resto. Isso tornava impossível uma tela de
    // edição parcial — exatamente o que faltava. Mesma disciplina já adotada
    // para o contrato em BUG-026 ("nunca apaga com vazio um campo que o
    // chamador não passou"). Na CRIAÇÃO nada muda: não há config anterior.
    const configAtualizada = resConfig.config
      ? await cfSvc.atualizar(resConfig.config.id, montarPayloadConfig({ ...resConfig.config, ...config }, contratoAtivo.id, vigenciaInicio, origem))
      : await cfSvc.criar(montarPayloadConfig(config, contratoAtivo.id, vigenciaInicio, origem));
    return sucesso({ contrato: contratoAtivo, config: configAtualizada });
  } catch (e) {
    return erro(CE_ERROR_CODES.COM006, `Falha ao atualizar configuração de faturamento: ${e.message}`);
  }
}

/**
 * Ponto de entrada para chamadores que não sabem de antemão se o paciente já tem
 * contrato em andamento (ex.: PacienteFormModal, tanto ao criar quanto ao editar) —
 * decide internamente entre criar e atualizar, reutilizando
 * `buscarContratoParaSincronizacao()`. Fase C (Achado 3, 2026-07-14): antes usava
 * `buscarContratoAtivo()` (vigente-only), o que causava criação de contratos
 * duplicados a cada edição do paciente (todo contrato nasce `rascunho`, nunca
 * era reconhecido como "já existe"). Nenhuma mudança na semântica vigente-only
 * usada pelo financeiro/validação comercial — só a decisão interna de criar vs.
 * atualizar passou a reconhecer qualquer contrato aberto.
 */
export async function sincronizarContrato({ pacienteId, contrato = {}, config = {}, origem = 'manual' }) {
  if (!pacienteId) return erro(CE_ERROR_CODES.COM007);

  const resAtivo = await buscarContratoParaSincronizacao(pacienteId);
  if (!resAtivo.ok) return resAtivo; // COM006/COM003

  return resAtivo.contrato
    ? atualizarContratoCompleto({ pacienteId, contrato, config, origem })
    : criarContratoCompleto({ pacienteId, contrato, config, origem });
}

export const comercialEngine = {
  // Escrita (TASK-COMERCIAL-002)
  criarContratoCompleto,
  atualizarContratoCompleto,
  sincronizarContrato,
  // Leitura (TASK-FIN-001)
  buscarContratoAtivo,
  buscarConfigAtivaPorContrato,
  buscarConfiguracaoComercial,
  validarConfiguracaoComercial,
  // Leitura em lote (TASK-FIN-003)
  buscarConfiguracoesComerciais,
};

export {
  buscarContratoAtivo,
  buscarConfigAtivaPorContrato,
  buscarConfiguracaoComercial,
  validarConfiguracaoComercial,
  buscarConfiguracoesComerciais,
} from './leitura';
export { CE_ERROR_CODES, CE_MESSAGES, STATUS_CONFIG_COMERCIAL } from './errorCodes';
export { mapearTipoCobrancaLegado, TIPO_COBRANCA_PARA_FATURAMENTO } from './mapeamentoLegado';
export default comercialEngine;
