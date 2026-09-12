/**
 * commercialProjectionEngine/index.js — Bloco E0 (EPIC CRM-002)
 *
 * MOTOR DE PROJEÇÃO COMERCIAL — a fonte ÚNICA de "como os dados comerciais
 * de um Cenário viram dados de Proposta" (fecha definitivamente o achado C7:
 * antes desta entrega existiam DUAS montagens vivas — workflowExecutor
 * `criarPropostaRascunhoWF` e PropostaFormModal `dadosPrecificacao` — com
 * histórico real de divergência, BUG-HML-Proposta-Vazia).
 *
 * ENGINE 100% PURO (fronteira R4.1): zero IO, zero PocketBase, zero React,
 * zero relógio. Consumido pelo executor (lib→lib) e pela UI SEMPRE via
 * fachada `cenarioService` (nunca import direto — §6.1 do MASTER).
 *
 * ═══════════════════════ PRINCÍPIO DO ESPELHAMENTO ═══════════════════════
 * NENHUM módulo operacional pode consumir diretamente um Cenário Comercial.
 * Sempre:  Cenário → ScenarioProjection → Proposta → Contrato → Financeiro/
 * Escalas/PAD/Documento Vivo.  Toda cópia de dado comercial passa OBRIGATO-
 * RIAMENTE por uma projeção deste engine — copiar campos do Scenario "à mão"
 * é violação arquitetural (referência oficial:
 * docs/auditoria-go-live/ARQUITETURA_ESPELHAMENTO_CENARIO_APROVADO.md).
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Extensões PLANEJADAS da cadeia de projeção (padrão para toda a plataforma;
 * NÃO implementadas — cada uma nasce quando o respectivo fluxo for evoluído,
 * absorvendo a montagem que hoje vive em workflow/service):
 *   - espelharPropostaNoContrato()    ← hoje em criarContratoRascunhoWF
 *   - espelharContratoFinanceiro()    ← hoje em comercialEngine.criarContratoCompleto
 *   - espelharContratoDocumento()     ← hoje no DocumentEngine (contexto)
 *   - espelharPlanoAssistencial()     ← hoje em criarPlanoAssistencial (W1.1)
 */

import { gerarItensPricing } from '@/lib/propostaItensPricing.js';
// CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — composição
// comercial (subtotal/desconto/impostos/total). Função PURA (zero IO), mesma
// fronteira de pureza deste engine — reuso do ÚNICO cálculo oficial (missão
// §19), nunca uma segunda implementação aqui.
import { calcularComposicaoComercial } from '@/lib/pricingEngine';

/**
 * PROJECTION SCHEMA VERSION = 1 (homologações E2.3/E2.4).
 * O que está versionado é o SCHEMA da projeção (shape/semântica do contrato
 * ScenarioProjection) — NÃO a projeção em si. Não confundir com a versão da
 * PROPOSTA (DEC-005) nem com a versão do CENÁRIO (`versao`/`motivo_versao`).
 * Gravada em cada opção do snapshot para que fotografias antigas continuem
 * autodescritivas ("com qual schema esta opção foi produzida").
 * Incrementar SOMENTE junto de mudança real no schema + atualização do
 * Projection Contract Test.
 */
// v2 (SDP-PO-012, correções do PO — 2026-08-12): `campos.observacoes`
// (campo OFICIAL da definição comercial, CAMPOS_COMERCIAIS_CENARIO) passa a
// ser projetado — consumido pelo bloco "Cenários Propostos" do documento da
// Proposta. Mudança ADITIVA (nenhuma chave renomeada/removida); contrato e
// golden snapshot atualizados em conjunto (contract.test.js/index.test.js).
// v3 (CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA, 2026-08-17): `campos`
// ganha a composição comercial da Negociação — `desconto_percentual`,
// `imposto_percentual`, `subtotal_comercial`, `valor_desconto`,
// `subtotal_liquido_comercial`, `valor_imposto`, `valor_total_comercial`
// (via `pricingEngine.calcularComposicaoComercial`, missão §19 — cálculo
// único). Consumido pelo bloco "Investimento" do documento da Proposta.
// Mudança ADITIVA (nenhuma chave renomeada/removida); contrato e golden
// snapshot atualizados em conjunto (contract.test.js/index.test.js).
export const PROJECTION_VERSION = 3;

/**
 * @typedef {object} ScenarioProjection — CONTRATO OFICIAL do que SAI de um
 * Cenário rumo à Proposta. Nenhum campo além destes pode ser copiado do
 * Scenario; a identidade do cenário (codigo, status, favorito, versao,
 * ordem_apresentacao, linhagem) NUNCA é projetada — vive só no Cenário.
 *
 * @property {object} campos — patch dos campos FLAT da proposta (espelho):
 *   tipo_precificacao · tipo_atendimento · valor_plantao · periodicidade ·
 *   ciclo · data_inicio_periodo · data_fim_periodo · dias_selecionados ·
 *   quantidade_personalizada · quantidade_plantoes · valor_mensal ·
 *   valor_por_periodo · valor_por_ciclo · valor_total · memoria_calculo ·
 *   observacoes_precificacao · configuracao_comercial · simulacao_id ·
 *   observacoes · desconto_percentual · imposto_percentual ·
 *   subtotal_comercial · valor_desconto · subtotal_liquido_comercial ·
 *   valor_imposto · valor_total_comercial (v3)
 * @property {Array}  itens — proposta_itens do espelho: itens "cuidador"
 *   derivados do pricing (fonte única `gerarItensPricing`) + os
 *   `itens_complementares` do cenário (Modelo B), já no formato da collection
 * @property {object} origem — rastreabilidade { cenarioId, codigo, titulo }
 * @property {boolean} pricingAtivo
 */

/**
 * Constrói a PROJEÇÃO de um Cenário (contrato Scenario, com
 * `resultado_pricing` CRU do pricingEngine). PURA e determinística.
 * Sem pricing calculado → projeção "inativa" (campos nulos), paridade com o
 * comportamento histórico do formulário sem precificação.
 *
 * @param {import('@/lib/simulacaoEngine').Scenario} scenario
 * @returns {ScenarioProjection}
 */
export function buildScenarioProjection(scenario = {}) {
  const pricing = scenario.resultado_pricing || null;
  const pricingAtivo = !!(scenario.tipo_precificacao && pricing && pricing.valorMensal != null);

  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — composição
  // comercial única (subtotal → desconto → subtotal líquido → impostos →
  // total), calculada aqui (ponto único de projeção) a partir do subtotal
  // JÁ RESOLVIDO pelo Pricing Engine (nunca recalculado) e dos percentuais
  // persistidos no cenário. Sem pricing ativo não há subtotal — os valores
  // monetários ficam `null` (mesmo padrão dos demais campos monetários da
  // projeção inativa), mas os percentuais permanecem visíveis (o operador
  // pode ter negociado desconto/imposto antes de definir a precificação).
  const composicaoComercial = calcularComposicaoComercial({
    subtotal: pricingAtivo ? (pricing.detalhamento?.valorProposta ?? pricing.valorMensal ?? 0) : 0,
    descontoPercentual: scenario.desconto_percentual || 0,
    impostoPercentual: scenario.imposto_percentual || 0,
  });
  const camposComerciais = {
    desconto_percentual: composicaoComercial.descontoPercentual,
    imposto_percentual: composicaoComercial.impostoPercentual,
    subtotal_comercial: pricingAtivo ? composicaoComercial.subtotal : null,
    valor_desconto: pricingAtivo ? composicaoComercial.valorDesconto : null,
    subtotal_liquido_comercial: pricingAtivo ? composicaoComercial.subtotalLiquido : null,
    valor_imposto: pricingAtivo ? composicaoComercial.valorImposto : null,
    valor_total_comercial: pricingAtivo ? composicaoComercial.total : null,
  };

  const campos = pricingAtivo
    ? {
        tipo_precificacao: scenario.tipo_precificacao,
        tipo_atendimento: scenario.tipo_atendimento || '',
        valor_plantao: scenario.valor_plantao ?? null,
        periodicidade: scenario.periodicidade || 'mensal',
        ciclo: pricing.detalhamento?.ciclo ?? scenario.periodicidade ?? null,
        data_inicio_periodo: scenario.data_inicio_periodo || null,
        data_fim_periodo: scenario.data_fim_periodo || null,
        dias_selecionados: Array.isArray(scenario.dias_selecionados) ? scenario.dias_selecionados : [],
        quantidade_personalizada: scenario.quantidade_personalizada ?? null,
        quantidade_plantoes: pricing.quantidadePlantoes ?? null,
        valor_mensal: pricing.valorMensal ?? null,
        valor_por_periodo: pricing.detalhamento?.valorPorPeriodo ?? null,
        valor_por_ciclo: pricing.detalhamento?.valorPorCiclo ?? null,
        valor_total: pricing.detalhamento?.valorProposta ?? pricing.valorMensal ?? null,
        // Memória: preferir a persistida no cenário (auditada); fallback à do cálculo.
        memoria_calculo: scenario.memoria_calculo || pricing.memoriaCalculo || null,
        observacoes_precificacao: pricing.observacoes ?? null,
        configuracao_comercial: pricing.detalhamento?.configuracaoComercial ?? null,
        // SDP-PO-012 (correções do PO): `observacoes` é campo OFICIAL da
        // definição comercial do cenário (CAMPOS_COMERCIAIS_CENARIO) mas não
        // era projetado — o documento multicenário (bloco "Cenários
        // Propostos") precisa dele. Aditivo: nenhum consumidor existente lê
        // esta chave; snapshots antigos simplesmente não a terão.
        observacoes: scenario.observacoes || null,
        ...(scenario.id ? { simulacao_id: scenario.id } : {}),
        ...camposComerciais,
      }
    : {
        tipo_precificacao: null, tipo_atendimento: scenario.tipo_atendimento || '',
        valor_plantao: null, periodicidade: null, ciclo: null,
        data_inicio_periodo: null, data_fim_periodo: null, dias_selecionados: null,
        quantidade_personalizada: null, quantidade_plantoes: null, valor_mensal: null,
        valor_por_periodo: null, valor_por_ciclo: null, valor_total: null,
        memoria_calculo: null, observacoes_precificacao: null, configuracao_comercial: null,
        observacoes: scenario.observacoes || null,
        ...(scenario.id ? { simulacao_id: scenario.id } : {}),
        ...camposComerciais,
      };

  const complementares = (Array.isArray(scenario.itens_complementares) ? scenario.itens_complementares : [])
    .map((it) => ({
      tipo_item: it.tipo_item || 'equipamento',
      descricao: it.descricao || '',
      quantidade: Number(it.quantidade) || 0,
      valor_unitario: Number(it.valor_unitario) || 0,
      observacoes: it.observacoes || '',
    }));

  const itens = pricingAtivo
    ? [
        ...gerarItensPricing({
          tipoPrecificacao: scenario.tipo_precificacao,
          quantidadePlantoes: pricing.quantidadePlantoes,
          valorPlantao: scenario.valor_plantao,
          tituloFallback: scenario.titulo || 'Atendimento Home Care',
        }),
        ...complementares,
      ]
    : complementares;

  return {
    campos,
    itens,
    origem: { cenarioId: scenario.id || null, codigo: scenario.codigo || null, titulo: scenario.titulo || null },
    pricingAtivo,
  };
}

/**
 * ESPELHA um Cenário na Proposta — devolve o patch de campos flat.
 * Açúcar sobre `buildScenarioProjection` para o consumo mais comum; quem
 * precisa também dos itens usa a projeção completa.
 *
 * @param {import('@/lib/simulacaoEngine').Scenario} scenario
 * @returns {object} patch para `propostas`
 */
export function espelharCenarioNaProposta(scenario = {}) {
  return buildScenarioProjection(scenario).campos;
}

/**
 * E2.3 — SNAPSHOT DA NEGOCIAÇÃO: materializa `snapshot_comercial.opcoes[]`
 * — a fotografia IMUTÁVEL do que foi comunicado ao cliente. PURA: recebe a
 * lista de cenários (quem busca/filtra é o service) e devolve uma opção por
 * cenário, cada uma sendo a PROJEÇÃO completa (contrato ScenarioProjection)
 * + `situacao`:
 *   - sem vencedor (`vencedorId` null → congelamento no ENVIO): 'oferecida';
 *   - com vencedor (ACEITE): 'escolhida' no vencedor, 'arquivada' nos demais.
 *
 * @param {Array<import('@/lib/simulacaoEngine').Scenario>} cenarios
 * @param {string|null} [vencedorId]
 * @returns {Array<{simulacao_id, codigo, titulo, situacao, pricingAtivo, campos, itens}>}
 */
export function buildNegotiationSnapshot(cenarios = [], vencedorId = null) {
  return cenarios.map((c) => {
    const projecao = buildScenarioProjection(c);
    return {
      projection_version: PROJECTION_VERSION,
      simulacao_id: c.id || null,
      codigo: c.codigo || null,
      titulo: c.titulo || null,
      situacao: vencedorId ? (c.id === vencedorId ? 'escolhida' : 'arquivada') : 'oferecida',
      pricingAtivo: projecao.pricingAtivo,
      campos: projecao.campos,
      itens: projecao.itens,
    };
  });
}

/**
 * E2.4 (fase Contrato) — ESPELHA a Proposta no Contrato: primeira extensão
 * planejada da cadeia de projeção (documentada desde o E0), absorvendo a
 * montagem que vivia em `criarContratoRascunhoWF`. PURA — devolve apenas os
 * campos CONTRATUAIS derivados do espelho comercial da proposta (o handler
 * continua dono do que é do CONTRATO: número, status, observações).
 *
 * Mapeamento oficial (idêntico ao comportamento consolidado do workflow):
 *   valor_mensal → valor_fixo · periodicidade → ciclo ·
 *   base_calculo = 'valor_fixo' se há valor mensal, senão 'por_plantao' ·
 *   referências proposta/EC/lead · decision_id propagado (mig 110 — a
 *   decisão comercial referenciável pela cadeia).
 *
 * @param {object} proposta — registro da proposta (espelho já aplicado)
 * @returns {object} patch contratual
 */
export function espelharPropostaNoContrato(proposta = {}) {
  return {
    base_calculo: proposta.valor_mensal ? 'valor_fixo' : 'por_plantao',
    valor_fixo: proposta.valor_mensal || null,
    ciclo: proposta.periodicidade || 'mensal',
    proposta_id: proposta.id || null,
    estudo_comercial_id: proposta.estudo_comercial_id || null,
    lead_id: proposta.lead_id || '',
    ...(proposta.decision_id ? { decision_id: proposta.decision_id } : {}),
  };
}

/**
 * E2.4 (fase Financeiro) — ESPELHA o Contrato na Configuração de Faturamento
 * (padrão `espelharOrigemNoDestino`). Absorve as DUAS montagens que viviam em
 * `criarConfigFaturamentoWF` (workflow de ativação) e
 * `comercialEngine.montarPayloadConfig` (criação/sincronização manual) —
 * mesma classe de problema do C7, agora eliminada por construção: paridade
 * entre os dois consumidores garantida por teste permanente
 * (`espelhamento-financeiro.test.js`).
 *
 * PURA — devolve APENAS o núcleo comercial da config; os consumidores seguem
 * donos da orquestração (contrato_id, vigência, ativo, origem, auditoria
 * EPIC-OPS-001). Aceita qualquer fonte contratual com o shape comercial
 * oficial (registro de `contratos` OU o objeto `config` das telas — DEC-007):
 * base_calculo · valor_fixo · ciclo · gatilho_data · dia_vencimento ·
 * regime · competencia_vencimento.
 *
 * REGRA UNIFICADORA (era divergência viva entre os dois pontos — achado da
 * implementação): `valor_fixo` só existe quando base_calculo === 'valor_fixo'
 * (senão null — NUNCA 0 fantasma); defaults oficiais: ciclo 'mensal',
 * gatilho 'dia_do_mes', regime 'vencido', competência 'mesmo_ciclo'.
 * Identidade/decisão (proposta_id, decision_id) NÃO são projetadas — a
 * config referencia o contrato via `contrato_id` (consumidor).
 *
 * @param {object} fonte — contrato (espelho comercial já aplicado) ou config
 * @returns {object} núcleo comercial da configuração de faturamento
 */
export function espelharContratoNoFinanceiro(fonte = {}) {
  const baseCalculo = fonte.base_calculo || 'valor_fixo';
  return {
    base_calculo: baseCalculo,
    valor_fixo: baseCalculo === 'valor_fixo' ? (fonte.valor_fixo ?? null) : null,
    ciclo: fonte.ciclo || 'mensal',
    gatilho_data: fonte.gatilho_data || 'dia_do_mes',
    dia_vencimento: fonte.dia_vencimento ?? null,
    regime: fonte.regime || 'vencido',
    competencia_vencimento: fonte.competencia_vencimento || 'mesmo_ciclo',
  };
}
